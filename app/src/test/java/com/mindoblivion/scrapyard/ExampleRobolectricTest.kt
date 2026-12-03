package com.mindoblivion.scrapyard

import android.content.Context
import androidx.test.core.app.ApplicationProvider
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class ExampleRobolectricTest {

  @Test
  fun `read string from context`() {
    val context = ApplicationProvider.getApplicationContext<Context>()
    val appName = context.getString(R.string.app_name)
    assertEquals("Scrap Yard Simulator", appName)
  }

  @Test
  fun `bundled web game entrypoint exists in assets`() {
    val context = ApplicationProvider.getApplicationContext<Context>()
    val html = context.assets.open("web/index.html").bufferedReader().use { it.readText() }
    org.junit.Assert.assertTrue(html.contains("Scrap Yard Simulator"))
  }

  @Test
  fun `billing state json carries pass ownership for the web game`() {
    val json = org.json.JSONObject(BillingManager.stateJson("restore", true, false, true, "$4.99"))
    assertEquals("yard_owner_pass", json.getString("productId"))
    org.junit.Assert.assertTrue(json.getBoolean("owned"))
    org.junit.Assert.assertFalse(json.getBoolean("pending"))
    assertEquals("$4.99", json.getString("price"))
  }
}
