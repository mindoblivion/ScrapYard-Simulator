package com.mindoblivion.scrapyard

import android.app.Activity
import android.content.Context

/**
 * Amazon Appstore (Fire tablets) v1.0: the Yard Owner Pass is not sold yet, so
 * this flavor links no billing SDK (no Google Play, no Amazon IAP). Every call
 * reports a single "store unavailable" state, which the game treats as
 * "Pass hidden" together with AndroidBridge.getStore() == "amazon".
 * Amazon IAP (entitlement SKU yard_owner_pass) is planned for v1.1.
 */
class NoStoreBilling(private val emit: (String) -> Unit) : PassBilling {
  @Volatile private var ended = false

  private fun report(event: String) {
    if (!ended) emit(PassState.json(event, owned = false, pending = false, available = false, price = null))
  }

  override fun start() = report("unavailable")

  override fun refresh(event: String) = report("unavailable")

  override fun launchPurchase(activity: Activity) = report("unavailable")

  override fun currentStateJson(): String =
      PassState.json("state", owned = false, pending = false, available = false, price = null)

  override fun end() {
    ended = true
  }
}

/** Flavor factory: the amazon build has no storefront billing in v1.0. */
@Suppress("UNUSED_PARAMETER")
fun createPassBilling(context: Context, emit: (String) -> Unit): PassBilling = NoStoreBilling(emit)
