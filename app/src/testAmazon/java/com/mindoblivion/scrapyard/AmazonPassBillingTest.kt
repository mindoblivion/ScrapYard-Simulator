package com.mindoblivion.scrapyard

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class AmazonPassBillingTest {
  @Test
  fun amazonBuildNeverOffersOrGrantsThePass() {
    assertEquals("amazon", BuildConfig.STORE)
    val events = mutableListOf<String>()
    val billing = createPassBilling(androidx.test.core.app.ApplicationProvider.getApplicationContext()) { events += it }
    billing.start()
    billing.refresh()
    for (raw in events + billing.currentStateJson()) {
      val o = JSONObject(raw)
      assertFalse(o.getBoolean("owned"))
      assertFalse(o.getBoolean("available"))
      assertTrue(o.isNull("price"))
    }
    billing.end()
    val before = events.size
    billing.refresh()
    assertEquals("no callbacks after end()", before, events.size)
  }

  @Test
  fun amazonBuildLinksNoGooglePlayBilling() {
    val present = try {
      Class.forName("com.android.billingclient.api.BillingClient"); true
    } catch (_: ClassNotFoundException) { false }
    assertFalse("Play Billing must not be on the amazon classpath", present)
  }
}
