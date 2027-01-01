package com.mindoblivion.scrapyard

import android.app.Activity
import android.content.Context

private class DisabledPassBilling : PassBilling {
  override fun start() = Unit

  override fun refresh(event: String) = Unit

  override fun launchPurchase(activity: Activity) = Unit

  override fun currentStateJson(): String = PassState.json("state", false, false, false, null)

  override fun end() = Unit
}

@Suppress("UNUSED_PARAMETER")
fun createPassBilling(context: Context, emit: (String) -> Unit): PassBilling = DisabledPassBilling()
