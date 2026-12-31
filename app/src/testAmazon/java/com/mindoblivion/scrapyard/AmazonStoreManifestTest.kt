package com.mindoblivion.scrapyard

import java.io.File
import javax.xml.parsers.DocumentBuilderFactory
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class AmazonStoreManifestTest {
  @Test
  fun `Amazon flavor declares protected IAP receiver without Play billing`() {
    val manifestFile = sequenceOf(
      File("src/amazon/AndroidManifest.xml"),
      File("app/src/amazon/AndroidManifest.xml"),
    ).firstOrNull { it.isFile }
    assertNotNull("Amazon flavor manifest must exist", manifestFile)

    val factory = DocumentBuilderFactory.newInstance()
    factory.isNamespaceAware = true
    val document = manifestFile!!.inputStream().use { factory.newDocumentBuilder().parse(it) }
    val androidNs = "http://schemas.android.com/apk/res/android"

    val permissions = document.getElementsByTagName("uses-permission")
    val permissionNames = (0 until permissions.length).mapNotNull { index ->
      permissions.item(index).attributes?.getNamedItemNS(androidNs, "name")?.nodeValue
    }.toSet()
    assertTrue(permissionNames.contains("android.permission.INTERNET"))
    assertTrue(permissionNames.contains("android.permission.ACCESS_NETWORK_STATE"))
    assertFalse(permissionNames.contains("com.android.vending.BILLING"))

    val receivers = document.getElementsByTagName("receiver")
    val receiver = (0 until receivers.length).map { receivers.item(it) }
      .firstOrNull { it.attributes?.getNamedItemNS(androidNs, "name")?.nodeValue ==
        "com.amazon.device.iap.ResponseReceiver" }
    assertNotNull("Amazon IAP response receiver must be declared", receiver)
    assertEquals("true", receiver!!.attributes.getNamedItemNS(androidNs, "exported")?.nodeValue)
    assertEquals(
      "com.amazon.inapp.purchasing.Permission.NOTIFY",
      receiver.attributes.getNamedItemNS(androidNs, "permission")?.nodeValue,
    )

    val activity = document.getElementsByTagName("activity").item(0)
    assertNotNull(activity)
    assertEquals(
      "userLandscape",
      activity!!.attributes.getNamedItemNS(androidNs, "screenOrientation")?.nodeValue,
    )
  }
}
