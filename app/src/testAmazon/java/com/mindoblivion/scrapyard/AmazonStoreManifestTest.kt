package com.mindoblivion.scrapyard

import android.content.Context
import android.content.pm.PackageManager
import androidx.test.core.app.ApplicationProvider
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class AmazonStoreManifestTest {
  @Test
  fun `Amazon variant declares protected IAP response receiver and no Play billing permission`() {
    val context = ApplicationProvider.getApplicationContext<Context>()
    val info = context.packageManager.getPackageInfo(
      context.packageName,
      PackageManager.GET_PERMISSIONS or PackageManager.GET_RECEIVERS,
    )
    val permissions = info.requestedPermissions?.toSet() ?: emptySet()
    assertTrue(permissions.contains("android.permission.INTERNET"))
    assertTrue(permissions.contains("android.permission.ACCESS_NETWORK_STATE"))
    assertFalse(permissions.contains("com.android.vending.BILLING"))

    val receiver = info.receivers?.firstOrNull {
      it.name == "com.amazon.device.iap.ResponseReceiver"
    }
    assertNotNull(receiver)
    assertTrue(receiver!!.exported)
    assertTrue(receiver.permission == "com.amazon.inapp.purchasing.Permission.NOTIFY")
  }
}
