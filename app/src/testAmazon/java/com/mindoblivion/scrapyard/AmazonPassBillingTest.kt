package com.mindoblivion.scrapyard

import android.app.Activity
import androidx.test.core.app.ApplicationProvider
import org.json.JSONObject
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

@RunWith(RobolectricTestRunner::class)
class AmazonPassBillingTest {
  @Test
  fun amazonBuildHasNoAmazonIapSdkAndPassBillingIsDisabled() {
    assertTrue(BuildConfig.STORE == "amazon")
    assertFalse(runCatching { Class.forName("com.amazon.device.iap.PurchasingService") }.isSuccess)

    val events = mutableListOf<String>()
    val billing = createPassBilling(ApplicationProvider.getApplicationContext(), events::add)
    billing.start()
    billing.refresh("restore")
    billing.launchPurchase(Activity())
    val state = JSONObject(billing.currentStateJson())
    billing.end()

    assertFalse(state.getBoolean("available"))
    assertFalse(state.getBoolean("owned"))
    assertTrue(events.isEmpty())
  }
}
