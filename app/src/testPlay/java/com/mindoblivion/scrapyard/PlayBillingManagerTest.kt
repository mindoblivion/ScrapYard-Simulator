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
  fun playBuildReportsPlayStoreAndKeepsLegacyStateJson() {
    assertEquals("play", BuildConfig.STORE)
    assertEquals(PassState.json("x", true, false, true, "$1"), BillingManager.stateJson("x", true, false, true, "$1"))
  }
}
