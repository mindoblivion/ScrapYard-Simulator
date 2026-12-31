package com.mindoblivion.scrapyard

import android.content.Context
import android.net.Uri
import android.content.pm.ActivityInfo
import android.content.pm.PackageManager
import androidx.test.core.app.ApplicationProvider
import java.io.ByteArrayInputStream
import java.io.IOException
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], manifest = "app/src/main/AndroidManifest.xml")
class ExampleRobolectricTest {

  @Test
  fun `privileged WebView trusts only the exact bundled HTTPS origin`() {
    assertTrue(isTrustedGameAssetUrl(Uri.parse("https://appassets.androidplatform.net/assets/web/index.html")))
    assertTrue(isTrustedGameAssetUrl(Uri.parse("https://appassets.androidplatform.net:443/assets/web/app.js")))
    assertFalse(isTrustedGameAssetUrl(Uri.parse("http://appassets.androidplatform.net/assets/web/index.html")))
    assertFalse(isTrustedGameAssetUrl(Uri.parse("https://example.com/script.js")))
    assertFalse(isTrustedGameAssetUrl(Uri.parse("https://appassets.androidplatform.net.evil.example/script.js")))
    assertFalse(isTrustedGameAssetUrl(Uri.parse("https://appassets.androidplatform.net:444/script.js")))
  }

  @Test
  fun `read string from context and comply with Play title limit`() {
    val context = ApplicationProvider.getApplicationContext<Context>()
    val appName = context.getString(R.string.app_name)
    assertEquals("Scrap Yard Simulator", appName)
    assertTrue("App title must be <= 30 chars for Play Policy", appName.length <= 30)
  }

  @Test
  fun `bundled web game entrypoint exists in assets`() {
    val context = ApplicationProvider.getApplicationContext<Context>()
    val html = context.assets.open("web/index.html").bufferedReader().use { it.readText() }
    assertTrue(html.contains("Scrap Yard Simulator"))
    assertFalse("Android bundle deletes icon-512.png so HTML must not request it", html.contains("icon-512.png"))

    val assetRefs = Regex("""(?:src|href)="\./([^"]+)"""").findAll(html).map { it.groupValues[1] }.toList()
    assertTrue("index.html should reference bundled assets", assetRefs.isNotEmpty())
    for (relPath in assetRefs) {
      context.assets.open("web/$relPath").use { stream ->
        assertTrue("Expected non-empty asset web/$relPath", stream.available() > 0)
      }
    }
  }

  @Test
  fun `manifest requests minimal offline permissions and sensorLandscape orientation`() {
    val context = ApplicationProvider.getApplicationContext<Context>()
    val flags = PackageManager.GET_PERMISSIONS or PackageManager.GET_ACTIVITIES
    val pkgInfo = context.packageManager.getPackageInfo(context.packageName, flags)
    val perms = pkgInfo.requestedPermissions?.toSet() ?: emptySet()

    assertTrue("VIBRATE permission must be declared", perms.contains("android.permission.VIBRATE"))
    assertFalse("Must not declare AD_ID", perms.contains("com.google.android.gms.permission.AD_ID"))
    assertFalse("Must not request broad storage", perms.contains("android.permission.MANAGE_EXTERNAL_STORAGE"))
    assertFalse("Must not request READ_EXTERNAL_STORAGE", perms.contains("android.permission.READ_EXTERNAL_STORAGE"))
    assertFalse("Must not request install packages", perms.contains("android.permission.REQUEST_INSTALL_PACKAGES"))
    assertFalse("Must not request camera", perms.contains("android.permission.CAMERA"))
    assertFalse("Must not request location", perms.contains("android.permission.ACCESS_FINE_LOCATION"))
    assertFalse("Must not declare coarse location", perms.contains("android.permission.ACCESS_COARSE_LOCATION"))
    assertFalse("Must not request microphone", perms.contains("android.permission.RECORD_AUDIO"))
    assertFalse("Must not request notifications", perms.contains("android.permission.POST_NOTIFICATIONS"))
    assertFalse("Must not request media access", perms.contains("android.permission.READ_MEDIA_IMAGES"))
    // Store billing SDKs require network access; disclosed in the privacy policy.
    assertTrue("Store billing requires INTERNET", perms.contains("android.permission.INTERNET"))
    assertTrue("Store billing requires ACCESS_NETWORK_STATE", perms.contains("android.permission.ACCESS_NETWORK_STATE"))

    val mainAct = pkgInfo.activities?.firstOrNull { it.name.endsWith("MainActivity") }
    assertEquals(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE, mainAct?.screenOrientation)
  }


  @Test
  fun `save import accepts bounded JSON and rejects oversized input`() {
    val json = """{"cash":100,"items":[]}"""
    assertEquals(
        json,
        readUtf8Limited(ByteArrayInputStream(json.toByteArray(Charsets.UTF_8)), json.toByteArray(Charsets.UTF_8).size),
    )

    var rejected = false
    try {
      readUtf8Limited(ByteArrayInputStream("12345".toByteArray(Charsets.UTF_8)), 4)
    } catch (_: IOException) {
      rejected = true
    }
    assertTrue("Oversized save imports must be rejected before unbounded allocation", rejected)
  }
}

