package com.mindoblivion.scrapyard

import android.app.Activity
import android.content.Context
import com.amazon.device.iap.PurchasingListener
import com.amazon.device.iap.PurchasingService
import com.amazon.device.iap.model.FulfillmentResult
import com.amazon.device.iap.model.ProductDataResponse
import com.amazon.device.iap.model.PurchaseResponse
import com.amazon.device.iap.model.PurchaseUpdatesResponse
import com.amazon.device.iap.model.UserDataResponse
import org.json.JSONObject

/**
 * Amazon Appstore IAP implementation for the Amazon product flavor.
 *
 * Yard Owner Pass is an Amazon ENTITLED item (non-consumable). Amazon's
 * purchase-update history is authoritative for restore/revocation; local
 * preferences are only a fast cache scoped to the signed-in Amazon user.
 */
class BillingManager(
  context: Context,
  private val emit: (String) -> Unit,
) : StoreBillingManager, PurchasingListener {

  companion object {
    const val PASS_PRODUCT_ID = "yard_owner_pass"
    private const val PREFS = "amazon_yard_owner_pass"
    private const val KEY_USER = "amazon_user_id"
    private const val KEY_OWNED = "owns_pass"
  }

  private val appContext = context.applicationContext
  private val prefs = appContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
  private var registered = false
  private var ended = false
  private var currentUserId: String? = null
  private var owned = false
  private var productPrice: String? = null
  private var productAvailable = false
  private var restoreOwned = false
  private var restoreInFlight = false
  private var restoreEvent = "restore"

  override fun start() {
    if (ended || registered) return
    registered = true
    PurchasingService.registerListener(appContext, this)
  }

  override fun refresh(event: String) {
    if (ended || restoreInFlight) return
    restoreInFlight = true
    restoreEvent = event
    restoreOwned = false
    // Amazon requires user, purchase history, and product validation requests.
    // Restore reads the full history; ordinary foreground sync asks for changes
    // since the previous request to avoid repeatedly downloading all receipts.
    PurchasingService.getUserData()
    PurchasingService.getProductData(setOf(PASS_PRODUCT_ID))
    PurchasingService.getPurchaseUpdates(event == "restore")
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
        if (currentUserId != nextUser) {
          currentUserId = nextUser
          owned = prefs.getString(KEY_USER, null) == nextUser &&
            prefs.getBoolean(KEY_OWNED, false)
        }
        report("user", available = true)
      }
      UserDataResponse.RequestStatus.FAILED,
      UserDataResponse.RequestStatus.NOT_SUPPORTED,
      null -> {
        productAvailable = false
        productPrice = null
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
        if (receipt.sku == PASS_PRODUCT_ID &&
          receipt.productType.toString() == "ENTITLED" &&
          !receipt.isCanceled
        ) {
          owned = true
          persistOwnership()
          // Entitlements are fulfilled only after the entitlement has been
          // persisted locally. A server-side RVS check is documented as a
          // production hardening requirement in docs/AMAZON_APPSTORE.md.
          PurchasingService.notifyFulfillment(
            receipt.receiptId,
            FulfillmentResult.FULFILLED
          )
          report("purchase", authoritative = false, available = true)
        } else {
          report("purchase_error", message = "Amazon returned an unexpected purchase item.")
        }
      }
      PurchaseResponse.RequestStatus.ALREADY_PURCHASED -> refresh("restore")
      PurchaseResponse.RequestStatus.PENDING -> report(
        "pending",
        message = "Amazon purchase is pending approval.",
        pending = true,
        authoritative = false,
        available = true,
      )
      PurchaseResponse.RequestStatus.INACTIVE_BASE_SUBSCRIPTION ->
        report("purchase_error", message = "Amazon returned an inactive subscription for a one-time pass.")
      PurchaseResponse.RequestStatus.FAILED -> report("purchase_error", message = "Amazon purchase was not completed.")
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
        if (!responseUser.isNullOrBlank()) {
          if (currentUserId != responseUser) {
            currentUserId = responseUser
            restoreOwned = false
          }
        }
        for (receipt in response.receipts) {
          if (receipt.sku != PASS_PRODUCT_ID) continue
          if (!receipt.isCanceled && receipt.productType.toString() == "ENTITLED") {
            restoreOwned = true
          }
        }
        if (response.hasMore()) {
          // The first restore request uses reset=true to read full history.
          // Amazon requires reset=false for subsequent pages; repeating true
          // would restart at page one and can loop forever.
          PurchasingService.getPurchaseUpdates(false)
        } else {
          restoreInFlight = false
          owned = restoreOwned
          persistOwnership()
          report(restoreEvent, authoritative = true, available = true)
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

  private fun persistOwnership() {
    val user = currentUserId ?: return
    prefs.edit()
      .putString(KEY_USER, user)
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
