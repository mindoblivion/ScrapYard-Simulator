package com.mindoblivion.scrapyard

import android.content.Context
import android.content.pm.PackageManager
import androidx.test.core.app.ApplicationProvider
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
class PlayBillingManagerTest {
  @Test
  fun `Play flavor retains Google Play billing permission`() {
    val context = ApplicationProvider.getApplicationContext<Context>()
    val info = context.packageManager.getPackageInfo(context.packageName, PackageManager.GET_PERMISSIONS)
    val permissions = info.requestedPermissions?.toSet() ?: emptySet()
    assertTrue(permissions.contains("com.android.vending.BILLING"))
  }

  @Test
  fun `billing state json carries Play store identity and pass ownership`() {
    val ownedJson = JSONObject(
      BillingManager.stateJson("restore", true, false, true, "$4.99", authoritative = true)
    )
    assertEquals("play", ownedJson.getString("store"))
    assertEquals("yard_owner_pass", ownedJson.getString("productId"))
    assertTrue(ownedJson.getBoolean("owned"))
    assertTrue(ownedJson.getBoolean("authoritative"))
    assertFalse(ownedJson.getBoolean("pending"))
    assertEquals("$4.99", ownedJson.getString("price"))

    val pendingJson = JSONObject(
      BillingManager.stateJson("purchase", false, true, true, "$4.99", authoritative = false)
    )
    assertFalse(pendingJson.getBoolean("owned"))
    assertTrue(pendingJson.getBoolean("pending"))
    assertFalse(pendingJson.getBoolean("authoritative"))

    val noPriceJson = JSONObject(BillingManager.stateJson("product", false, false, true, null))
    assertTrue(noPriceJson.has("price"))
    assertTrue(noPriceJson.isNull("price"))
  }
}
