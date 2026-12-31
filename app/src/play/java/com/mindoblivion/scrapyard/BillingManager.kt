package com.mindoblivion.scrapyard

import android.app.Activity
import android.content.Context
import com.android.billingclient.api.AcknowledgePurchaseParams
import com.android.billingclient.api.BillingClient
import com.android.billingclient.api.BillingClientStateListener
import com.android.billingclient.api.BillingFlowParams
import com.android.billingclient.api.BillingResult
import com.android.billingclient.api.PendingPurchasesParams
import com.android.billingclient.api.ProductDetails
import com.android.billingclient.api.Purchase
import com.android.billingclient.api.PurchasesUpdatedListener
import com.android.billingclient.api.QueryProductDetailsParams
import com.android.billingclient.api.QueryPurchasesParams
import org.json.JSONObject

/**
 * Google Play Billing for the one-time, non-consumable "Yard Owner Pass".
 *
 * The game (a WebView) never talks to Play directly. It asks through the JS
 * bridge (MainActivity.AndroidPlatformBridge) and receives every state change
 * as one JSON object through `window.__onBillingUpdate(json)`. The Play
 * purchase query is the source of truth: on every connect and every resume we
 * re-query owned purchases and report them, so a refund or a purchase made on
 * another device is reflected the next time the app comes to the front.
 *
 * Rules followed here:
 *  - Grant only when purchaseState == PURCHASED (never while PENDING).
 *  - Acknowledge every PURCHASED, unacknowledged pass (Play refunds after 3 days
 *    without acknowledgement).
 *  - Pending purchases (cash / delayed payment) are reported as `pending` so the
 *    game can say "waiting for payment" without unlocking anything.
 */
class BillingManager(
    context: Context,
    private val emit: (String) -> Unit,
) : PurchasesUpdatedListener, StoreBillingManager {

  companion object {
    const val PASS_PRODUCT_ID = "yard_owner_pass"

    /** Discard owned-purchase query results made stale by a newer purchase callback. */
    internal fun shouldApplyOwnedQuery(queryGeneration: Long, currentGeneration: Long): Boolean =
        queryGeneration == currentGeneration

    /** Pure mapping used by the bridge and unit tests. */
    fun stateJson(
        event: String,
        owned: Boolean,
        pending: Boolean,
        available: Boolean,
        price: String?,
        message: String? = null,
        authoritative: Boolean = false,
    ): String {
      val o = JSONObject()
      o.put("event", event)
      o.put("store", "play")
      o.put("productId", PASS_PRODUCT_ID)
      o.put("owned", owned)
      o.put("pending", pending)
      o.put("available", available)
      o.put("authoritative", authoritative)
      // Always send price (explicit null when Play has not returned one) so the
      // game can clear a stale price and re-gate the buy button.
      o.put("price", price ?: JSONObject.NULL)
      if (message != null) o.put("message", message)
      return o.toString()
    }
  }

  private val client: BillingClient =
      BillingClient.newBuilder(context.applicationContext)
          .setListener(this)
          .enablePendingPurchases(
              PendingPurchasesParams.newBuilder().enableOneTimeProducts().build()
          )
          .enableAutoServiceReconnection()
          .build()

  @Volatile private var passDetails: ProductDetails? = null
  @Volatile private var owned = false
  @Volatile private var pending = false
  @Volatile private var connecting = false
  @Volatile private var ended = false
  // Prevent an older restore query from revoking a purchase confirmed while it was in flight.
  @Volatile private var purchaseUpdateGeneration = 0L

  private fun price(): String? = passDetails?.oneTimePurchaseOfferDetails?.formattedPrice

  private fun report(event: String, message: String? = null, authoritative: Boolean = false) {
    if (ended) return
    val ready = client.isReady
    // Never leave a stale price enabled after the Play billing connection drops.
    emit(stateJson(event, owned, pending, ready, if (ready) price() else null, message, authoritative))
  }

  override fun start() {
    if (ended) return
    if (client.isReady) {
      refresh()
      return
    }
    if (connecting) return
    connecting = true
    client.startConnection(
        object : BillingClientStateListener {
          override fun onBillingSetupFinished(result: BillingResult) {
            if (ended) {
              connecting = false
              return
            }
            connecting = false
            if (result.responseCode == BillingClient.BillingResponseCode.OK) {
              queryProduct()
              queryOwned("restore")
            } else {
              report("unavailable")
            }
          }

          override fun onBillingServiceDisconnected() {
            connecting = false
            if (!ended) report("unavailable")
            // enableAutoServiceReconnection() reconnects on the next call.
          }
        }
    )
  }

  /** Re-query product + owned purchases (called on resume and on "Restore"). */
  override fun refresh(event: String) {
    if (ended) return
    if (!client.isReady) {
      start()
      return
    }
    // Re-query whenever we lack a usable price (product was inactive / query
    // failed / offer missing), so Restore also recovers the price gate.
    if (price() == null) queryProduct()
    queryOwned(event)
  }

  private fun queryProduct() {
    val params =
        QueryProductDetailsParams.newBuilder()
            .setProductList(
                listOf(
                    QueryProductDetailsParams.Product.newBuilder()
                        .setProductId(PASS_PRODUCT_ID)
                        .setProductType(BillingClient.ProductType.INAPP)
                        .build()
                )
            )
            .build()
    client.queryProductDetailsAsync(params) { result, detailsResult ->
      if (ended) return@queryProductDetailsAsync
      if (result.responseCode == BillingClient.BillingResponseCode.OK) {
        passDetails =
            detailsResult.productDetailsList.firstOrNull { it.productId == PASS_PRODUCT_ID }
        report("product")
      } else {
        passDetails = null
        report("product_error")
      }
    }
  }

  private fun queryOwned(event: String) {
    val generationAtStart = purchaseUpdateGeneration
    val params =
        QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build()
    client.queryPurchasesAsync(params) { result, purchases ->
      if (ended) return@queryPurchasesAsync
      if (!shouldApplyOwnedQuery(generationAtStart, purchaseUpdateGeneration)) {
        // A purchase callback arrived after this query started. Its empty result
        // is no longer authoritative; query again against the newer Play state.
        queryOwned(event)
      } else if (result.responseCode == BillingClient.BillingResponseCode.OK) {
        applyPurchases(purchases, event, authoritative = true)
      } else {
        report("restore_error")
      }
    }
  }

  override fun launchPurchase(activity: Activity) {
    if (ended) return
    val details = passDetails
    // Price gate: never launch Play's flow before Play returned the real
    // localized price the player was shown.
    if (!client.isReady || details == null || price() == null) {
      report("purchase_error")
      refresh()
      return
    }
    if (owned) {
      report("owned")
      return
    }
    val flow =
        BillingFlowParams.newBuilder()
            .setProductDetailsParamsList(
                listOf(
                    BillingFlowParams.ProductDetailsParams.newBuilder()
                        .setProductDetails(details)
                        .build()
                )
            )
            .build()
    val result = client.launchBillingFlow(activity, flow)
    if (result.responseCode != BillingClient.BillingResponseCode.OK) {
      report("purchase_error")
    }
  }

  override fun onPurchasesUpdated(result: BillingResult, purchases: MutableList<Purchase>?) {
    if (ended) return
    when (result.responseCode) {
      BillingClient.BillingResponseCode.OK -> {
        purchaseUpdateGeneration += 1
        applyPurchases(purchases ?: emptyList(), "purchase", authoritative = false)
      }
      BillingClient.BillingResponseCode.USER_CANCELED -> report("cancelled")
      BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED -> {
        purchaseUpdateGeneration += 1
        queryOwned("restore")
      }
      else -> report("purchase_error")
    }
  }

  /**
   * @param authoritative true for a full owned-purchases query: absence of the
   *   pass then means "not owned" (e.g. refunded). Purchase-flow updates only
   *   ever add.
   */
  private fun applyPurchases(purchases: List<Purchase>, event: String, authoritative: Boolean) {
    var nowOwned = if (authoritative) false else owned
    var nowPending = if (authoritative) false else pending
    for (p in purchases) {
      if (!p.products.contains(PASS_PRODUCT_ID)) continue
      when (p.purchaseState) {
        Purchase.PurchaseState.PURCHASED -> {
          nowOwned = true
          nowPending = false
          if (!p.isAcknowledged) acknowledge(p)
        }
        Purchase.PurchaseState.PENDING -> if (!nowOwned) nowPending = true
        else -> Unit
      }
    }
    owned = nowOwned
    pending = nowPending
    report(event, authoritative = authoritative)
  }

  private fun acknowledge(p: Purchase) {
    val params = AcknowledgePurchaseParams.newBuilder().setPurchaseToken(p.purchaseToken).build()
    client.acknowledgePurchase(params) { result ->
      if (ended) return@acknowledgePurchase
      if (result.responseCode != BillingClient.BillingResponseCode.OK) {
        // Will be retried on the next resume / restore query (still unacknowledged).
        report("ack_error")
      }
    }
  }

  override fun currentStateJson(): String =
      stateJson("state", owned, pending, client.isReady, if (client.isReady) price() else null)

  override fun end() {
    if (ended) return
    // endConnection also cancels an in-flight setup; checking isReady here
    // leaks the client when the Activity is destroyed during initial connect.
    ended = true
    connecting = false
    client.endConnection()
  }
}
