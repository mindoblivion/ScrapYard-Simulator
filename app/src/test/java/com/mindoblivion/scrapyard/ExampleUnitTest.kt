package com.mindoblivion.scrapyard

import org.junit.Assert.*
import org.junit.Test

/**
 * Example local unit test, which will execute on the development machine (host).
 *
 * See [testing documentation](http://d.android.com/tools/testing).
 */
class ExampleUnitTest {
  @Test
  fun addition_isCorrect() {
    assertEquals(4, 2 + 2)
  }

  @Test
  fun olderOwnedPurchaseQueryCannotOverrideNewerPurchaseCallback() {
    assertFalse(BillingManager.shouldApplyOwnedQuery(4L, 5L))
    assertTrue(BillingManager.shouldApplyOwnedQuery(5L, 5L))
  }
}
