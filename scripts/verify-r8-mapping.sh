#!/usr/bin/env bash
# Fails the build if R8 renamed or removed the JS bridge methods or the Play Billing API.
# Usage: verify-r8-mapping.sh <mapping.txt> [play|amazon]   (amazon: asserts Play Billing is ABSENT)
set -euo pipefail
MAP="${1:-app/build/outputs/mapping/playRelease/mapping.txt}"
STORE_FLAVOR="${2:-play}"
[ -f "$MAP" ] || { echo "::error::R8 mapping not found at $MAP (was minify on?)"; exit 1; }
fail=0
BRIDGE='com.mindoblivion.scrapyard.MainActivity$AndroidPlatformBridge'
if ! grep -qF "$BRIDGE -> $BRIDGE:" "$MAP"; then echo "::error::bridge class renamed/removed"; fail=1; fi
# Methods of the bridge class block (indented lines until the next class line)
block=$(awk -v c="$BRIDGE -> " 'index($0,c)==1{f=1;next} f&&/^[^ #]/{f=0} f' "$MAP")
for m in getPlatform getStore vibrate exportSaveJson requestImportSaveJson billingState billingPurchase billingRestore exitApp; do
  # R8 lines look like "    1:3:void vibrate(long):154:156 -> vibrate" (line ranges optional)
  line=$(echo "$block" | grep -E "[ .]$m\([^)]*\)(:[0-9:]+)? -> " | head -n1 || true)
  if [ -n "$line" ] && echo "$line" | grep -Eq " -> $m$"; then echo "ok   bridge.$m"; else echo "::error::bridge method $m renamed/removed: ${line:-<not in mapping>}"; fail=1; fi
done
if [ "$STORE_FLAVOR" = "amazon" ]; then
  if grep -qE '^com\.android\.billingclient\.|^com\.google\.android\.gms\.|^com\.google\.firebase\.' "$MAP"; then
    echo "::error::amazon build contains Google Play Billing / GMS / Firebase classes"; fail=1
  else
    echo "ok   amazon build has no Play Billing / GMS / Firebase classes"
  fi
else
  for c in com.android.billingclient.api.BillingClient com.android.billingclient.api.BillingClientStateListener com.android.billingclient.api.BillingResult com.android.billingclient.api.Purchase com.android.billingclient.api.PurchasesUpdatedListener com.android.billingclient.api.ProductDetails com.android.billingclient.api.BillingFlowParams com.android.billingclient.api.AcknowledgePurchaseParams com.android.billingclient.api.PendingPurchasesParams com.android.billingclient.api.QueryProductDetailsParams com.android.billingclient.api.QueryPurchasesParams; do
    if grep -qF "$c -> $c:" "$MAP"; then echo "ok   $c"; else echo "::error::$c renamed/removed"; fail=1; fi
  done
fi
if [ $fail -ne 0 ]; then echo "--- bridge block in mapping ---"; echo "$block" | head -n 60; fi
exit $fail
