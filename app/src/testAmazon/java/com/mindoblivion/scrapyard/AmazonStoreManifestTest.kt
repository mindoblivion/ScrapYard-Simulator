package com.mindoblivion.scrapyard

import java.io.File
import javax.xml.parsers.DocumentBuilderFactory
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class AmazonStoreManifestTest {
  @Test
  fun amazonManifestDoesNotDeclareBillingPermissionsOrIapReceiver() {
    val manifestFile = sequenceOf(
      File("src/amazon/AndroidManifest.xml"),
      File("app/src/amazon/AndroidManifest.xml"),
    ).firstOrNull { it.isFile }
    assertTrue("Amazon flavor manifest must exist", manifestFile?.isFile == true)

    val factory = DocumentBuilderFactory.newInstance()
    factory.isNamespaceAware = true
    val manifest = factory.newDocumentBuilder().parse(manifestFile)
    val androidNs = "http://schemas.android.com/apk/res/android"
    val permissions = manifest.getElementsByTagName("uses-permission")
    for (i in 0 until permissions.length) {
      val permission = permissions.item(i).attributes.getNamedItemNS(androidNs, "name").nodeValue
      assertFalse(permission in setOf("android.permission.INTERNET", "android.permission.ACCESS_NETWORK_STATE"))
    }

    assertTrue(manifest.getElementsByTagName("receiver").length == 0)
    assertTrue(manifest.getElementsByTagName("queries").length == 0)
  }
}
