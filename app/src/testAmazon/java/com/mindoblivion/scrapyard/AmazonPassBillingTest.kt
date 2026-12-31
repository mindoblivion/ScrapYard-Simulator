package com.mindoblivion.scrapyard

import java.io.File
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class AmazonPassBillingTest {
  @Test
  fun amazonFlavorDoesNotLinkGooglePlayBilling() {
    assertFalse(
      "Play Billing must not be on the Amazon runtime classpath",
      runCatching { Class.forName("com.android.billingclient.api.BillingClient") }.isSuccess,
    )
    assertTrue(BuildConfig.STORE == "amazon")
  }

  @Test
  fun amazonPurchaseGrantRequiresRvsVerification() {
    val sourceFile = sequenceOf(
      File("src/amazon/java/com/mindoblivion/scrapyard/StoreBilling.kt"),
      File("app/src/amazon/java/com/mindoblivion/scrapyard/StoreBilling.kt"),
    ).firstOrNull { it.isFile }
    assertTrue("Amazon billing implementation must exist", sourceFile?.isFile == true)
    val source = sourceFile!!.readText()
    assertTrue(source.contains("BuildConfig.AMAZON_RVS_URL"))
    assertTrue(source.contains("verifyReceipts(userId, listOf(receipt.receiptId))"))
    assertTrue(source.contains("FulfillmentResult.FULFILLED"))
    assertTrue(source.contains("purchaseUpdatesReset || receiptIds.isNotEmpty()"))
    assertTrue(source.contains("if (endpoint.isBlank())"))
    assertFalse(source.contains("AMAZON_RVS_SHARED_SECRET"))
  }
}
