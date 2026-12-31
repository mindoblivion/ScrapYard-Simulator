package com.mindoblivion.scrapyard

import android.app.Activity

/**
 * Store-neutral contract used by the WebView bridge.
 * Each product flavor supplies exactly one BillingManager implementation:
 * Google Play in src/play and Amazon Appstore in src/amazon.
 */
interface StoreBillingManager {
  fun start()
  fun refresh(event: String = "restore")
  fun launchPurchase(activity: Activity)
  fun currentStateJson(): String
  fun end()
}
