#!/usr/bin/env bash
# Fails the build if R8 renamed or removed the JS bridge methods or the Play Billing API.
set -euo pipefail
STORE_FLAVOR="${STORE_FLAVOR:-play}"
MAP="${1:-app/build/outputs/mapping/${STORE_FLAVOR}Release/mapping.txt}"
[ -f "$MAP" ] || { echo "::error::R8 mapping not found at $MAP (was minify on?)"; exit 1; }
fail=0
BRIDGE='com.mindoblivion.scrapyard.AndroidPlatformBridge'
HAPTICS='com.mindoblivion.scrapyard.AndroidHapticsBridge'
if ! grep -qF "$BRIDGE -> $BRIDGE:" "$MAP"; then echo "::error::bridge class renamed/removed"; fail=1; fi
# Methods of the bridge class block (indented lines until the next class line)
block=$(awk -v c="$BRIDGE -> " 'index($0,c)==1{f=1;next} f&&/^[^ #]/{f=0} f' "$MAP")
for m in getPlatform getStore exportSaveJson requestImportSaveJson billingState billingPurchase billingRestore exitApp; do
  # R8 lines look like "    1:3:void vibrate(long):154:156 -> vibrate" (line ranges optional)
  line=$(echo "$block" | grep -E "[ .]$m\([^)]*\)(:[0-9:]+)? -> " | head -n1 || true)
  if [ -n "$line" ] && echo "$line" | grep -Eq " -> $m$"; then echo "ok   bridge.$m"; else echo "::error::bridge method $m renamed/removed: ${line:-<not in mapping>}"; fail=1; fi
done
haptics_block=$(awk -v c="$HAPTICS -> " 'index($0,c)==1{f=1;next} f&&/^[^ #]/{f=0} f' "$MAP")
haptics_line=$(echo "$haptics_block" | grep -E '[ .]vibrate\\([^)]*\\)(:[0-9:]+)? -> ' | head -n1 || true)
if [ -n "$haptics_line" ] && echo "$haptics_line" | grep -Eq ' -> vibrate
  for c in com.amazon.device.iap.PurchasingService com.amazon.device.iap.PurchasingListener com.amazon.device.iap.ResponseReceiver com.amazon.device.iap.model.PurchaseResponse com.amazon.device.iap.model.PurchaseUpdatesResponse com.amazon.device.iap.model.ProductDataResponse com.amazon.device.iap.model.FulfillmentResult; do
    if grep -qF "$c -> $c:" "$MAP"; then echo "ok   $c"; else echo "::error::$c renamed/removed"; fail=1; fi
  done
else
  for c in com.android.billingclient.api.BillingClient com.android.billingclient.api.BillingClientStateListener com.android.billingclient.api.BillingResult com.android.billingclient.api.Purchase com.android.billingclient.api.PurchasesUpdatedListener com.android.billingclient.api.ProductDetails com.android.billingclient.api.BillingFlowParams com.android.billingclient.api.AcknowledgePurchaseParams com.android.billingclient.api.PendingPurchasesParams com.android.billingclient.api.QueryProductDetailsParams com.android.billingclient.api.QueryPurchasesParams; do
    if grep -qF "$c -> $c:" "$MAP"; then echo "ok   $c"; else echo "::error::$c renamed/removed"; fail=1; fi
  done
fi
if [ $fail -ne 0 ]; then echo "--- bridge block in mapping ---"; echo "$block" | head -n 60; fi
exit $fail
; then echo "ok   haptics.vibrate"; else echo "::error::haptics method vibrate renamed/removed: ${haptics_line:-<not in mapping>}"; fail=1; fi
if [ "$STORE_FLAVOR" = "amazon" ]; then
  for c in com.amazon.device.iap.PurchasingService com.amazon.device.iap.PurchasingListener com.amazon.device.iap.ResponseReceiver com.amazon.device.iap.model.PurchaseResponse com.amazon.device.iap.model.PurchaseUpdatesResponse com.amazon.device.iap.model.ProductDataResponse com.amazon.device.iap.model.FulfillmentResult; do
    if grep -qF "$c -> $c:" "$MAP"; then echo "ok   $c"; else echo "::error::$c renamed/removed"; fail=1; fi
  done
else
  for c in com.android.billingclient.api.BillingClient com.android.billingclient.api.BillingClientStateListener com.android.billingclient.api.BillingResult com.android.billingclient.api.Purchase com.android.billingclient.api.PurchasesUpdatedListener com.android.billingclient.api.ProductDetails com.android.billingclient.api.BillingFlowParams com.android.billingclient.api.AcknowledgePurchaseParams com.android.billingclient.api.PendingPurchasesParams com.android.billingclient.api.QueryProductDetailsParams com.android.billingclient.api.QueryPurchasesParams; do
    if grep -qF "$c -> $c:" "$MAP"; then echo "ok   $c"; else echo "::error::$c renamed/removed"; fail=1; fi
  done
fi
if [ $fail -ne 0 ]; then echo "--- bridge block in mapping ---"; echo "$block" | head -n 60; fi
exit $fail
