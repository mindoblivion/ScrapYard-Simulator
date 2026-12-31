package com.mindoblivion.scrapyard

import java.io.File
import javax.xml.parsers.DocumentBuilderFactory
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test

class BaseManifestPolicyTest {
  @Test
  fun baseManifestKeepsMinimalPermissionsAndLandscapeOrientation() {
    val manifestFile = sequenceOf(
      File("src/main/AndroidManifest.xml"),
      File("app/src/main/AndroidManifest.xml"),
    ).firstOrNull { it.isFile }
    assertNotNull("Base Android manifest must exist", manifestFile)

    val factory = DocumentBuilderFactory.newInstance()
    factory.isNamespaceAware = true
    val document = manifestFile!!.inputStream().use { factory.newDocumentBuilder().parse(it) }
    val androidNs = "http://schemas.android.com/apk/res/android"
    val permissions = document.getElementsByTagName("uses-permission")
    val names = (0 until permissions.length).mapNotNull { index ->
      permissions.item(index).attributes?.getNamedItemNS(androidNs, "name")?.nodeValue
    }.toSet()

    assertTrue(names.contains("android.permission.VIBRATE"))
    for (forbidden in listOf(
      "com.google.android.gms.permission.AD_ID",
      "android.permission.MANAGE_EXTERNAL_STORAGE",
      "android.permission.READ_EXTERNAL_STORAGE",
      "android.permission.REQUEST_INSTALL_PACKAGES",
      "android.permission.CAMERA",
      "android.permission.ACCESS_FINE_LOCATION",
      "android.permission.ACCESS_COARSE_LOCATION",
      "android.permission.RECORD_AUDIO",
      "android.permission.POST_NOTIFICATIONS",
      "android.permission.READ_MEDIA_IMAGES",
    )) {
      assertFalse("Base manifest must not request $forbidden", names.contains(forbidden))
    }

    val activities = document.getElementsByTagName("activity")
    val main = (0 until activities.length).map { activities.item(it) }
      .firstOrNull { it.attributes?.getNamedItemNS(androidNs, "name")?.nodeValue == ".MainActivity" }
    assertNotNull("MainActivity must be declared", main)
    assertEquals("sensorLandscape", main!!.attributes.getNamedItemNS(androidNs, "screenOrientation")?.nodeValue)
  }
}
