package com.mindoblivion.scrapyard

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class PlayBillingManagerTest {
  @Test
  fun olderOwnedPurchaseQueryCannotOverrideNewerPurchaseCallback() {
    assertFalse(BillingManager.shouldApplyOwnedQuery(4L, 5L))
    assertTrue(BillingManager.shouldApplyOwnedQuery(5L, 5L))
  }
}
