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
@Config(sdk = [34])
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
    val play = BuildConfig.STORE == "play"
    if (play) {
      assertTrue("Play Billing permission must be merged", perms.contains("com.android.vending.BILLING"))
    } else {
      assertEquals("amazon", BuildConfig.STORE)
      assertFalse("Amazon build must not carry Play Billing", perms.contains("com.android.vending.BILLING"))
      // Amazon flavor: nothing beyond the Play build's own set may appear.
      val allowed = setOf(
          "android.permission.VIBRATE",
          "android.permission.INTERNET",
          context.packageName + ".DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION",
      )
      assertTrue("Unexpected amazon permissions: " + (perms - allowed), allowed.containsAll(perms))
    }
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
    // Merged by Play Billing only, disclosed in the privacy policy / data safety.
    assertTrue("INTERNET present (Play Billing merge / amazon parity)", perms.contains("android.permission.INTERNET"))
    assertEquals("Only Play Billing merges ACCESS_NETWORK_STATE", play, perms.contains("android.permission.ACCESS_NETWORK_STATE"))

    val mainAct = pkgInfo.activities?.firstOrNull { it.name.endsWith("MainActivity") }
    val expectedOrientation =
        if (play) ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE else ActivityInfo.SCREEN_ORIENTATION_USER_LANDSCAPE
    assertEquals(expectedOrientation, mainAct?.screenOrientation)
  }

  @Test
  fun `billing state json carries pass ownership and keeps pending purchases unowned`() {
    val ownedJson = org.json.JSONObject(PassState.json("restore", true, false, true, "$4.99", authoritative = true))
    assertEquals("yard_owner_pass", ownedJson.getString("productId"))
    assertTrue(ownedJson.getBoolean("owned"))
    assertTrue(ownedJson.getBoolean("authoritative"))
    assertFalse(ownedJson.getBoolean("pending"))
    assertEquals("$4.99", ownedJson.getString("price"))

    val pendingJson = org.json.JSONObject(PassState.json("purchase", false, true, true, "$4.99", authoritative = false))
    assertFalse(pendingJson.getBoolean("owned"))
    assertTrue(pendingJson.getBoolean("pending"))
    assertFalse(pendingJson.getBoolean("authoritative"))

    // No Play price yet: explicit JSON null so the game clears any stale price
    // and keeps the buy button gated.
    val noPriceJson = org.json.JSONObject(PassState.json("product", false, false, true, null))
    assertTrue(noPriceJson.has("price"))
    assertTrue(noPriceJson.isNull("price"))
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

