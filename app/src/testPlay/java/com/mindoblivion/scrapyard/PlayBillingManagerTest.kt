package com.mindoblivion.scrapyard

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class PlayBillingManagerTest {
  @Test
  fun olderOwnedPurchaseQueryCannotOverrideNewerPurchaseCallback() {
    assertFalse(BillingManager.shouldApplyOwnedQuery(4L, 5L))
    assertTrue(BillingManager.shouldApplyOwnedQuery(5L, 5L))
  }

  @Test
  fun playBuildReportsPlayStoreAndKeepsProductId() {
    // Plain JVM test (android.jar org.json is stubbed here); JSON shape is covered
    // by the Robolectric test in src/test.
    assertEquals("play", BuildConfig.STORE)
    assertEquals(PassState.PASS_PRODUCT_ID, BillingManager.PASS_PRODUCT_ID)
  }
}
