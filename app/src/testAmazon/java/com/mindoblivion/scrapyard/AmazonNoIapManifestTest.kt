package com.mindoblivion.scrapyard

import java.io.File
import javax.xml.parsers.DocumentBuilderFactory
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** The Fire manifest used while Amazon IAP is switched off (AMAZON_IAP_ENABLED=false). */
class AmazonNoIapManifestTest {
  @Test
  fun `IAP-off Amazon manifest carries no IAP receiver, queries or network-state permission`() {
    val manifestFile = sequenceOf(
      File("src/amazonNoIap/AndroidManifest.xml"),
      File("app/src/amazonNoIap/AndroidManifest.xml"),
    ).firstOrNull { it.isFile }
    assertNotNull("IAP-off Amazon manifest must exist", manifestFile)

    val factory = DocumentBuilderFactory.newInstance()
    factory.isNamespaceAware = true
    val document = manifestFile!!.inputStream().use { factory.newDocumentBuilder().parse(it) }
    val androidNs = "http://schemas.android.com/apk/res/android"

    val permissions = document.getElementsByTagName("uses-permission")
    val names = (0 until permissions.length).mapNotNull { index ->
      permissions.item(index).attributes?.getNamedItemNS(androidNs, "name")?.nodeValue
    }.toSet()
    assertEquals(setOf("android.permission.INTERNET"), names)
    assertEquals(0, document.getElementsByTagName("receiver").length)
    assertEquals(0, document.getElementsByTagName("queries").length)

    val activity = document.getElementsByTagName("activity").item(0)
    assertNotNull(activity)
    assertEquals(
      "userLandscape",
      activity!!.attributes.getNamedItemNS(androidNs, "screenOrientation")?.nodeValue,
    )
  }

  @Test
  fun `Amazon IAP stays off unless the build switch turns it on`() {
    val gradle = sequenceOf(File("build.gradle.kts"), File("app/build.gradle.kts")).first { it.isFile }.readText()
    assertTrue(gradle.contains("AMAZON_IAP_ENABLED"))
    assertTrue(gradle.contains("?: \"false\""))
    assertFalse(BuildConfig.STORE != "amazon")
  }
}
