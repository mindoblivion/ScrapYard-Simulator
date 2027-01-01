package com.mindoblivion.scrapyard

import android.app.Activity
import android.content.Context
import android.os.Handler
import android.os.Looper
import com.amazon.device.iap.PurchasingListener
import com.amazon.device.iap.PurchasingService
import com.amazon.device.iap.model.FulfillmentResult
import com.amazon.device.iap.model.ProductDataResponse
import com.amazon.device.iap.model.PurchaseResponse
import com.amazon.device.iap.model.PurchaseUpdatesResponse
import com.amazon.device.iap.model.UserDataResponse
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

/**
 * Amazon Appstore IAP implementation for the Amazon product flavor.
 *
 * Yard Owner Pass is an Amazon ENTITLED item. Amazon RVS is authoritative:
 * client callbacks and local preferences never grant access by themselves.
 */
class BillingManager(
  context: Context,
  private val emit: (String) -> Unit,
) : PassBilling, PurchasingListener {

  companion object {
    const val PASS_PRODUCT_ID = "yard_owner_pass"
    private const val PREFS = "amazon_yard_owner_pass"
    private const val KEY_USER = "amazon_user_id"
    private const val KEY_OWNED = "owns_pass"
  }

  private val appContext = context.applicationContext
  private val prefs = appContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
  private val mainHandler = Handler(Looper.getMainLooper())
  private var registered = false
  private var ended = false
  private var currentUserId: String? = prefs.getString(KEY_USER, null)
  private var owned = currentUserId != null && prefs.getBoolean(KEY_OWNED, false)
  private var productPrice: String? = null
  private var productAvailable = false
  private var restoreInFlight = false
  private var restoreEvent = "restore"
  private var purchaseUpdatesReset = true
  private val restoreReceiptIds = linkedSetOf<String>()

  override fun start() {
    if (ended || registered) return
    registered = true
    PurchasingService.registerListener(appContext, this)
  }

  override fun refresh(event: String) {
    if (ended || restoreInFlight) return
    restoreInFlight = true
    restoreEvent = event
    restoreReceiptIds.clear()
    // A new Amazon user requires a complete restore. We decide reset=true only
    // after getUserData identifies the active user.
    purchaseUpdatesReset = event == "restore" || currentUserId == null
    PurchasingService.getUserData()
    PurchasingService.getProductData(setOf(PASS_PRODUCT_ID))
  }

  override fun launchPurchase(activity: Activity) {
    if (ended) return
    if (!productAvailable || productPrice.isNullOrBlank()) {
      report("purchase_error", message = "Amazon Appstore price is unavailable.")
      refresh("restore")
      return
    }
    PurchasingService.purchase(PASS_PRODUCT_ID)
  }

  override fun currentStateJson(): String =
    stateJson("state", owned, available = productAvailable, price = productPrice)

  override fun end() {
    ended = true
  }

  override fun onUserDataResponse(response: UserDataResponse) {
    if (ended) return
    when (response.requestStatus) {
      UserDataResponse.RequestStatus.SUCCESSFUL -> {
        val nextUser = response.userData.userId
        val userChanged = currentUserId != nextUser
        if (userChanged) {
          currentUserId = nextUser
          owned = prefs.getString(KEY_USER, null) == nextUser &&
            prefs.getBoolean(KEY_OWNED, false)
        }
        purchaseUpdatesReset = restoreEvent == "restore" || userChanged
        report("user", authoritative = userChanged, available = true)
        if (restoreInFlight) PurchasingService.getPurchaseUpdates(purchaseUpdatesReset)
      }
      UserDataResponse.RequestStatus.FAILED,
      UserDataResponse.RequestStatus.NOT_SUPPORTED,
      null -> {
        productAvailable = false
        productPrice = null
        restoreInFlight = false
        report("unavailable", message = "Amazon Appstore is unavailable.", available = false)
      }
    }
  }

  override fun onProductDataResponse(response: ProductDataResponse) {
    if (ended) return
    if (response.requestStatus == ProductDataResponse.RequestStatus.SUCCESSFUL) {
      val product = response.productData[PASS_PRODUCT_ID]
      productAvailable = product != null &&
        product.productType.toString() == "ENTITLED" &&
        product.price.isNotBlank()
      productPrice = if (productAvailable) product?.price else null
      report(if (productAvailable) "product" else "product_error")
    } else {
      productAvailable = false
      productPrice = null
      report("unavailable", message = "Amazon Appstore product data is unavailable.")
    }
  }

  override fun onPurchaseResponse(response: PurchaseResponse) {
    if (ended) return
    when (response.requestStatus) {
      PurchaseResponse.RequestStatus.SUCCESSFUL -> {
        val receipt = response.receipt
        if (receipt.sku != PASS_PRODUCT_ID || receipt.productType.toString() != "ENTITLED") {
          report("purchase_error", message = "Amazon returned an unexpected purchase item.")
          return
        }
        val userId = response.userData?.userId ?: currentUserId
        if (userId.isNullOrBlank()) {
          report("purchase_error", message = "Amazon account details are unavailable.")
          return
        }
        verifyReceipts(userId, listOf(receipt.receiptId)) { validReceiptIds ->
          if (validReceiptIds == null) {
            report("purchase_error", message = "Purchase verification is temporarily unavailable.")
          } else if (receipt.receiptId in validReceiptIds) {
            currentUserId = userId
            owned = true
            persistOwnership(userId)
            PurchasingService.notifyFulfillment(receipt.receiptId, FulfillmentResult.FULFILLED)
            report("purchase", authoritative = false, available = true)
          } else {
            report("purchase_error", message = "Amazon could not verify this purchase.")
          }
        }
      }
      PurchaseResponse.RequestStatus.ALREADY_PURCHASED -> refresh("restore")
      PurchaseResponse.RequestStatus.PENDING -> report(
        "purchase",
        message = "Amazon purchase is pending approval.",
        pending = true,
        authoritative = false,
        available = true,
      )
      PurchaseResponse.RequestStatus.INACTIVE_BASE_SUBSCRIPTION ->
        report("purchase_error", message = "Amazon returned an inactive subscription for a one-time pass.")
      PurchaseResponse.RequestStatus.FAILED ->
        report("purchase_error", message = "Amazon purchase was not completed.")
      PurchaseResponse.RequestStatus.INVALID_SKU,
      PurchaseResponse.RequestStatus.NOT_SUPPORTED,
      null -> report("purchase_error", message = "Amazon purchase could not be completed.")
    }
  }

  override fun onPurchaseUpdatesResponse(response: PurchaseUpdatesResponse) {
    if (ended) return
    when (response.requestStatus) {
      PurchaseUpdatesResponse.RequestStatus.SUCCESSFUL -> {
        val responseUser = response.userData?.userId
        if (!responseUser.isNullOrBlank() && responseUser != currentUserId) {
          restoreInFlight = false
          restoreReceiptIds.clear()
          report("restore_error", message = "Amazon account changed during purchase restoration.")
          return
        }
        for (receipt in response.receipts) {
          if (receipt.sku == PASS_PRODUCT_ID &&
            receipt.productType.toString() == "ENTITLED" &&
            receipt.receiptId.isNotBlank()
          ) {
            // Include canceled receipts: RVS, not the local callback, decides validity.
            restoreReceiptIds.add(receipt.receiptId)
          }
        }
        if (response.hasMore()) {
          PurchasingService.getPurchaseUpdates(false)
        } else {
          val userId = responseUser ?: currentUserId
          val receiptIds = restoreReceiptIds.toList()
          if (userId.isNullOrBlank()) {
            restoreInFlight = false
            report("restore_error", message = "Amazon account details are unavailable.")
          } else if (receiptIds.isEmpty()) {
            restoreInFlight = false
            // An incremental sync with no pass receipts says nothing about a
            // previously owned entitlement. Only full history can revoke it.
            if (purchaseUpdatesReset) {
              owned = false
              persistOwnership(userId)
            }
            report(restoreEvent, authoritative = purchaseUpdatesReset, available = true)
          } else {
            verifyReceipts(userId, receiptIds) { validReceiptIds ->
              restoreInFlight = false
              if (validReceiptIds == null) {
                report("restore_error", message = "Amazon purchase verification is temporarily unavailable.")
              } else {
                currentUserId = userId
                owned = validReceiptIds.isNotEmpty()
                persistOwnership(userId)
                // Complete any restored receipt that was not fulfilled before the app closed.
                validReceiptIds.forEach { receiptId ->
                  PurchasingService.notifyFulfillment(receiptId, FulfillmentResult.FULFILLED)
                }
                // A changed pass receipt is authoritative once RVS has checked every receipt.
                report(
                  restoreEvent,
                  authoritative = purchaseUpdatesReset || receiptIds.isNotEmpty(),
                  available = true,
                )
              }
            }
          }
        }
      }
      PurchaseUpdatesResponse.RequestStatus.FAILED,
      PurchaseUpdatesResponse.RequestStatus.NOT_SUPPORTED,
      null -> {
        restoreInFlight = false
        report("restore_error", message = "Amazon purchase history could not be restored.")
      }
    }
  }

  /**
   * Verify receipts through the developer-operated RVS Worker. Its URL is
   * public build configuration; the Amazon shared secret remains server-side.
   * A null result means verification is unavailable and must never grant access.
   */
  private fun verifyReceipts(
    userId: String,
    receiptIds: List<String>,
    onComplete: (Set<String>?) -> Unit,
  ) {
    val endpoint = BuildConfig.AMAZON_RVS_URL
    if (endpoint.isBlank()) {
      onComplete(null)
      return
    }
    Thread({
      var verified: Set<String>? = null
      var connection: HttpURLConnection? = null
      try {
        connection = (URL(endpoint).openConnection() as HttpURLConnection).apply {
          requestMethod = "POST"
          connectTimeout = 8_000
          readTimeout = 12_000
          doOutput = true
          setRequestProperty("Content-Type", "application/json")
          setRequestProperty("Accept", "application/json")
        }
        val body = JSONObject()
          .put("userId", userId)
          .put("receipts", JSONArray(receiptIds.map { JSONObject().put("receiptId", it) }))
          .toString()
        connection.outputStream.use { it.write(body.toByteArray(Charsets.UTF_8)) }
        if (connection.responseCode in 200..299) {
          val responseText = connection.inputStream.bufferedReader().use { it.readText() }
          val response = JSONObject(responseText)
          if (response.optBoolean("verified", false)) {
            val ids = response.optJSONArray("validReceiptIds") ?: JSONArray()
            verified = (0 until ids.length())
              .mapNotNull { ids.optString(it).takeIf(String::isNotBlank) }
              .toSet()
          }
        }
      } catch (_: Exception) {
        // Fail closed; callers retain cached ownership on transient failures.
      } finally {
        connection?.disconnect()
      }
      if (!ended) mainHandler.post { if (!ended) onComplete(verified) }
    }, "amazon-rvs-verification").start()
  }

  private fun persistOwnership(userId: String) {
    prefs.edit()
      .putString(KEY_USER, userId)
      .putBoolean(KEY_OWNED, owned)
      .apply()
  }

  private fun report(
    event: String,
    authoritative: Boolean = false,
    message: String? = null,
    available: Boolean = productAvailable,
    pending: Boolean = false,
  ) {
    if (ended) return
    emit(stateJson(event, owned, available, productPrice, authoritative, message, pending))
  }

  private fun stateJson(
    event: String,
    owned: Boolean,
    available: Boolean,
    price: String?,
    authoritative: Boolean = false,
    message: String? = null,
    pending: Boolean = false,
  ): String {
    val json = JSONObject()
      .put("event", event)
      .put("store", "amazon")
      .put("productId", PASS_PRODUCT_ID)
      .put("owned", owned)
      .put("pending", pending)
      .put("available", available)
      .put("authoritative", authoritative)
      .put("price", price ?: JSONObject.NULL)
    if (message != null) json.put("message", message)
    return json.toString()
  }
}


/** Amazon flavor factory for the store-neutral native bridge. */
fun createPassBilling(context: Context, emit: (String) -> Unit): PassBilling = BillingManager(context, emit)
