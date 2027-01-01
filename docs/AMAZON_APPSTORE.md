# Amazon Appstore / Fire tablet release

This repository now has separate Android store variants:

- `play`: Google Play Billing, unchanged store product ID `yard_owner_pass`.
- `amazon`: Amazon Appstore IAP using the Amazon Appstore SDK 3.0.9 and the same game entitlement SKU, `yard_owner_pass`.

Both variants use the same application ID (`com.mindoblivion.scrapyard`), game assets, save format, and game code. Do not install the two variants over one another during QA unless the signing certificate and application ID match.

## Amazon IAP switch (off for the 1.0 launch)

Amazon IAP is built in but **dormant by default**. The switch is the Gradle property / environment variable `AMAZON_IAP_ENABLED` (GitHub: repository variable `AMAZON_IAP_ENABLED`). With it unset or `false`:

- `BuildConfig.PASS_SOLD` is `false` on the `amazon` flavor; `MainActivity` never creates the Amazon billing manager, and the bridge's `isPassSold()` returns `false`.
- The game hides the Yard Owner Pass on Fire: no title/pause/career/settings entry points, no Restore Purchases, no price. Owner-only content stays locked and opens a short "Coming soon to Fire tablets" card.
- The amazon flavor uses `app/src/amazonNoIap/AndroidManifest.xml`: no IAP `ResponseReceiver`, no Appstore package queries, no `ACCESS_NETWORK_STATE` (INTERNET only, plus VIBRATE from main).
- CI skips the RVS Worker readiness gate, so a signed Amazon build needs only the signing secrets. The release workflow fails if an IAP-off Amazon APK still has `ACCESS_NETWORK_STATE` or the IAP receiver.

To turn the Pass on for Fire later:

1. Deploy `amazon-rvs-worker` with `AMAZON_RVS_ENV=production` and the Worker secret `AMAZON_RVS_SHARED_SECRET` (the Developer Console shared key). Check `/health` reports `"ready":true` and `"environment":"production"`.
2. Set the repository variable `AMAZON_RVS_URL` to `https://<worker>/v1/amazon/verify`.
3. Add the app-specific `app/src/main/assets/AppstoreAuthenticationKey.pem` from the Developer Console.
4. Create the Entitlement IAP item `yard_owner_pass` in the Developer Console, and complete payment and tax info there.
5. Set the repository variable `AMAZON_IAP_ENABLED=true` (or build with `-PAMAZON_IAP_ENABLED=true`), bump versionCode, rebuild and test purchase, restore and refund on a real Fire tablet.
6. Update the Amazon listing and privacy answers: the app then has an IAP and makes receipt-verification network calls.

## Fire tablet compatibility profile

| Setting | Current value | Notes |
|---|---:|---|
| Application ID | `com.mindoblivion.scrapyard` | Must remain stable for the Amazon listing |
| minSdk | 24 | Supports Fire OS 6 / API 25 and newer; Fire OS 5 devices are excluded |
| targetSdk | 36 | Meets Amazon's published Fire OS 16 minimum |
| Compile SDK | 37.1 | Build-time SDK; does not raise the target SDK |
| Orientation | Sensor landscape | The game is designed for landscape play |
| Hardware acceleration | Enabled | Required for the WebView / WebGL game |
| Camera / GPS / telephony | Not required | Do not add unnecessary hardware feature requirements |

Amazon accepts APK and AAB binaries for the Fire OS release track. The Appstore can convert an AAB into optimized APKs. Review the supported-device list after uploading because manifest features, minimum API, screen support, and device filters affect availability.

## Amazon Developer Console setup

Before the first store test:

1. Create the Scrap Yard Simulator app listing in the Amazon Developer Console for **Fire OS**.
2. Use package name `com.mindoblivion.scrapyard`.
3. Add a one-time **Entitlement** IAP item with SKU exactly `yard_owner_pass`.
4. Give the item the title **Yard Owner Pass** and a description matching the in-game benefits.
5. Configure the regional price. The game reads Amazon's localized price at runtime; it does not hard-code a dollar price.
6. Make the IAP item available to the app's test release and production release.
7. Update the public English and Spanish privacy-policy pages to include Amazon Appstore IAP before public release.

The SKU must match exactly. If the SKU is missing, unavailable, or configured as Consumable/Subscription instead of Entitlement, the in-game purchase stays disabled.

## Build commands

From the repository root:

```bash
# Google Play variant
./gradlew :app:assemblePlayDebug :app:testPlayDebugUnitTest
./gradlew :app:bundlePlayRelease :app:assemblePlayRelease

# Amazon Fire variant
./gradlew :app:assembleAmazonDebug :app:testAmazonDebugUnitTest
./gradlew :app:bundleAmazonRelease :app:assembleAmazonRelease
```

The Amazon SDK dependency is `com.amazon.device:amazon-appstore-sdk:3.0.9`, the latest release listed in Amazon's Appstore SDK release notes as of May 2026. Before production, download the app-specific `AppstoreAuthenticationKey.pem` public key from the Amazon Developer Console and place it at `app/src/main/assets/AppstoreAuthenticationKey.pem` as required by Amazon's Android SDK integration guide. This PEM is a public verification key, not the RVS shared secret; do not substitute a placeholder. The SDK reads it from the merged Android assets at runtime. The Amazon flavor adds the Appstore/Test Client package visibility declarations, Internet permission, and the protected Appstore `ResponseReceiver`; the Google Play flavor does not merge those Amazon-only declarations.

## Sandbox purchase test

Use an actual Fire tablet with Amazon App Tester installed. The App Tester config file must be generated from the Amazon Developer Console so its SKU matches `yard_owner_pass`.

1. Install and open Amazon App Tester on the Fire tablet.
2. Push the generated configuration file:
   ```bash
   adb push amazon.sdktester.json /sdcard/amazon.sdktester.json
   ```
3. Enable sandbox routing:
   ```bash
   adb shell setprop debug.amazon.sandboxmode debug
   ```
4. Install the Amazon debug build and test product details, localized price, successful purchase, cancel, restore after app restart, restore after reinstall, and cancellation/refund revocation.
5. Reboot and repeat the sandbox property step if necessary; Amazon documents that the property is not persistent across reboot.
6. Before producing a production binary, clear sandbox mode:
   ```bash
   adb shell setprop debug.amazon.sandboxmode ""
   ```

Never submit a sandbox-configured build or a build signed with a disposable CI key.

## Release verification checklist

- [ ] Amazon Developer Console listing exists and package name matches.
- [ ] `yard_owner_pass` is configured as an Entitlement and is available in target regions.
- [ ] Amazon's displayed price matches the intended commercial price.
- [ ] Amazon App Tester passes purchase, cancel, restore, account-switch, and refund/cancellation tests.
- [ ] Physical Fire tablet QA passes at supported screen sizes and densities.
- [ ] WebView/WebGL performance, audio, haptics, safe areas, save import/export, pause/resume, and low-memory recovery are tested on device.
- [ ] English and Spanish public privacy pages are updated and reachable.
- [ ] Release AAB/APK is signed with the permanent owner-controlled release key, not the CI throwaway key.
- [ ] Store listing icon, screenshots, feature graphic, age rating, content declarations, and support contact are entered in the Amazon Console.
- [ ] Amazon pre-submission checklist and physical-device test are complete.

## Receipt verification (required before purchases can unlock)

The repository includes a Cloudflare Worker in `amazon-rvs-worker/`. It accepts the Amazon app-specific user ID and receipt IDs, verifies them directly with Amazon RVS, and returns only receipt IDs whose SKU is exactly `yard_owner_pass`, product type is `ENTITLED`, and `cancelDate` is null. HTTP 400/410 receipts are treated as invalid; throttling, configuration errors, and upstream failures fail closed. The Worker never returns or logs the shared secret.

Deploy and configure it from the repository root:

```bash
npx wrangler deploy --config amazon-rvs-worker/wrangler.toml
npx wrangler secret put AMAZON_RVS_SHARED_SECRET --config amazon-rvs-worker/wrangler.toml
```

For sandbox testing, set `AMAZON_RVS_ENV=sandbox` in the Worker variables and use any non-empty sandbox shared secret. For production, set `AMAZON_RVS_ENV=production` and use the Developer Console shared key. Keep the secret in the Worker secret store only; never commit it or package it in the Android app.

Set the public Worker endpoint as Gradle build configuration when producing the Amazon variant:

```bash
./gradlew -PAMAZON_RVS_URL=https://YOUR-WORKER.workers.dev/v1/amazon/verify :app:assembleAmazonDebug
./gradlew -PAMAZON_RVS_URL=https://YOUR-WORKER.workers.dev/v1/amazon/verify :app:bundleAmazonRelease
```

The endpoint is public configuration, not a credential. If it is missing or RVS cannot be reached, the Amazon app does not grant or fulfill the purchase. The Worker `/health` endpoint reports only readiness and environment (never the secret). Signed release workflows require `ready=true` and `environment=production`; a sandbox Worker is accepted for debug testing but rejected for signed release. For signed release builds in GitHub Actions, set the repository variable `AMAZON_RVS_URL` to this deployed HTTPS endpoint. The release workflow refuses to create a signed Amazon release if that variable is missing. Signing credentials remain separate GitHub secrets and are not needed for debug verification. Purchase restoration also uses RVS to revoke canceled receipts. Incremental resume sync preserves an existing entitlement when Amazon returns no changed pass receipts; a full history restore is authoritative.

Worker checks run in CI with Node's built-in test runner. Before production, deploy the Worker, configure the production secret, build with its endpoint, and test purchases and refunds on a physical Fire tablet.

## Official references

- [Amazon Appstore SDK integration](https://developer.amazon.com/docs/appstore-sdk/integrate-appstore-sdk)
- [Amazon Appstore SDK release notes](https://developer.amazon.com/docs/appstore-sdk/release-notes)
- [Amazon Appstore SDK IAP implementation](https://developer.amazon.com/docs/in-app-purchasing/iap-implement-iap)
- [Transition to the Appstore SDK](https://developer.amazon.com/docs/in-app-purchasing/transitioning-to-appstore-sdk)
- [Fire OS device filtering and compatibility](https://developer.amazon.com/docs/app-submission/device-filtering-and-compatibility)
- [Amazon Appstore submission](https://developer.amazon.com/docs/app-submission/publish-app-login-and-add-app)
- [Amazon's official Kotlin IAP sample](https://github.com/AmazonAppDev/amazon-iap-kotlin)

## Pull-request release gate

GitHub Actions runs both the Android minified release rehearsal and the Amazon Fire release build for pull requests targeting `main`. These jobs verify the optimized R8 mappings, including the JavaScript bridge methods exposed to the WebView, and validate the Amazon flavor's permissions and absence of Play Billing / Google Play services. When production signing secrets are not configured, the workflows use disposable CI keys; those artifacts are for verification only and must never be uploaded to a store. A green compile-only CI run is not a substitute for the minified release checks.
