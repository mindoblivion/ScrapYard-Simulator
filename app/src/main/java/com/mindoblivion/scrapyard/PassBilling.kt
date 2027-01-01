package com.mindoblivion.scrapyard

import android.app.Activity
import org.json.JSONObject

/**
 * Store-neutral contract between the WebView bridge and the storefront that
 * sells the Yard Owner Pass. Each product flavor provides `createPassBilling`:
 *  - play:   Google Play Billing (BillingManager in src/play)
 *  - amazon: Amazon Appstore IAP (BillingManager in src/amazon)
 *
 * Every state change reaches the game as one JSON object (see [PassState.json])
 * through `window.__onBillingUpdate(json)`; the bridge contract is unchanged.
 */
interface PassBilling {
  fun start()
  fun refresh(event: String = "restore")
  fun launchPurchase(activity: Activity)
  fun currentStateJson(): String
  fun end()
}

object PassState {
  const val PASS_PRODUCT_ID = "yard_owner_pass"

  /** Pure mapping used by the bridge and unit tests. */
  fun json(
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
    o.put("productId", PASS_PRODUCT_ID)
    o.put("owned", owned)
    o.put("pending", pending)
    o.put("available", available)
    o.put("authoritative", authoritative)
    // Always send price (explicit null when the store has not returned one) so the
    // game can clear a stale price and re-gate the buy button.
    o.put("price", price ?: JSONObject.NULL)
    if (message != null) o.put("message", message)
    return o.toString()
  }
}
