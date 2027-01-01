# Amazon Appstore release runbook — Scrap Yard Simulator

This is the operational checklist for the Fire tablet build. The implementation source of truth is [docs/AMAZON_APPSTORE.md](../docs/AMAZON_APPSTORE.md); this file covers release preparation and the owner-controlled console steps.

## App identity

- App name: Scrap Yard Simulator
- Android application ID: `com.mindoblivion.scrapyard`
- Amazon storefront flavor: `amazon`
- Amazon IAP product ID: `yard_owner_pass`
- IAP type: **ENTITLED** (one-time, non-consumable entitlement)

**Do not confuse the Amazon App SKU with the IAP product ID or Android application ID.** The App SKU is the developer-console listing identifier chosen by the account owner. The IAP SKU is fixed in the app as `yard_owner_pass`. The package/application ID must remain `com.mindoblivion.scrapyard`.

## Current release status

| Area | Status | Evidence / next action |
|---|---|---|
| Amazon flavor source and SDK integration | Implemented | See `docs/AMAZON_APPSTORE.md` |
| Amazon IAP entitlement SKU | Implemented in app | Create/configure matching `yard_owner_pass` item in Developer Console |
| WebView bridge R8 preservation | Verified in optimized Play and Amazon builds | PR #172 merged; CI workflows passed |
| Amazon RVS Worker code | Implemented | Production URL and secret still require owner configuration |
| Amazon authentication PEM | Required, not supplied to repository | Obtain app-specific public PEM from Developer Console; place at `app/src/main/assets/AppstoreAuthenticationKey.pem` |
| Permanent signing key | Generated locally; compatibility with any prior production identity must be confirmed | Never commit key material |
| Store listing and artwork | Repository assets exist; re-check actual files and dimensions before upload | Do not rely on paths copied from old workspaces |
| Physical Fire tablet QA | Not verified | Run App Tester / Live App Testing on supported hardware |
| Store submission | Not submitted | Account owner reviews and explicitly submits |

CI builds made with a disposable signing key are **rehearsal artifacts only**. They are not upload-ready. A passing workflow does not mean the app has been submitted or approved.

## 1. Build and verification

From the repository root:

```bash
npm ci
npm test -- --run
npm run build
./gradlew :app:testAmazonDebugUnitTest :app:assembleAmazonDebug
./gradlew :app:bundleAmazonRelease :app:assembleAmazonRelease
```

The release workflow must pass the optimized R8 mapping verification for the Amazon flavor. Verify the output package ID, version name/code, target SDK, merged permissions, and absence of Google Play Billing in the Amazon artifact.

Use the signed release workflow only after all owner-controlled configuration below is complete. Retain both APK and AAB outputs where generated, and record their SHA-256 hashes. Confirm the final artifact came from the exact main commit intended for release.

## 2. Owner-controlled setup

These actions require access to the developer's private accounts and must be completed by the account owner:

1. **Amazon Developer Console:** create or open the Fire OS app listing. Confirm package ID `com.mindoblivion.scrapyard`. The console's App SKU is a separate listing identifier; do not reuse `yard_owner_pass` as the app SKU unless that is the owner's deliberate listing choice.
2. **IAP:** create `yard_owner_pass` as an **Entitlement**, with the correct title, description, price, and availability in every intended marketplace. Ensure it is enabled for the test and production releases.
3. **Authentication PEM:** download the app-specific `AppstoreAuthenticationKey.pem` public key from the Amazon Developer Console and place it at `app/src/main/assets/AppstoreAuthenticationKey.pem`. Do not create a placeholder or substitute a different app's key.
4. **RVS Worker:** configure the Cloudflare Workers subdomain, set `AMAZON_RVS_SHARED_SECRET` as a Worker secret, and verify the production `/health` endpoint reports ready. Never put the shared secret in source control, app assets, or chat.
5. **GitHub repository variable:** set `AMAZON_RVS_URL` to the HTTPS production Worker endpoint ending in `/v1/amazon/verify`.
6. **Signing:** add `KEYSTORE_BASE64`, `STORE_PASSWORD`, and `KEY_PASSWORD` as GitHub Actions secrets. First confirm the permanent keystore is compatible with any previously uploaded production package. Do not replace an existing signing identity without a deliberate migration plan.
7. **Store account:** complete developer registration, identity checks, two-step verification, tax/payment details required for paid features, and support-contact details directly in the console.

No secrets or personal contact details belong in this repository's public documentation.

## 3. Fire tablet testing

Use Amazon App Tester with a real supported Fire tablet. Verify at minimum:

- Fresh install, launch, landscape layout, safe areas, and navigation.
- WebGL rendering, frame pacing, memory use, suspend/resume, and low-memory recovery.
- Audio, haptics, touch controls, and Android Back behavior.
- Save persistence, export, import, and recovery after process restart.
- Yard Owner Pass product details and localized price.
- Successful purchase, user cancellation, restore after restart and reinstall, account change, refund/cancellation revocation, and offline/upstream-failure behavior.
- English and Spanish strings and all store screenshots against the actual build.

Do not claim Fire hardware compatibility until physical-device testing has passed. If no device is available, use Amazon Live App Testing with owner-approved testers and record the limitation.

## 4. Store listing and release track

Prepare and validate:

- Display title and descriptions that match the Amazon build.
- Required Fire tablet icons and the required number of genuine in-game screenshots in Amazon's currently accepted dimensions.
- Feature graphic, if used.
- Content rating, target audience, privacy answers, export-compliance declaration, and a reachable support contact.
- Supported-device selection based on actual performance and manifest compatibility; do not make blanket exclusions based only on assumptions.
- Testing notes that accurately describe the current build and IAP behavior.

Upload the signed production APK or AAB generated from the verified release commit. Inspect the console's manifest and device compatibility report. Confirm package ID, version code, permissions, and supported devices before proceeding.

**The account owner must review every declaration and press Submit for review.** Do not submit, schedule, or publish a release without explicit owner authorization. Save the App ID, release ID, submitted version, artifact hash, and console status after the owner submits.

## 5. Release blockers

A production upload is not ready until all of the following are true:

- [ ] Latest main commit passes CI, web tests, Android tests, Play optimized release, and Amazon optimized release.
- [ ] App-specific Amazon authentication PEM is present at the documented asset path.
- [ ] Amazon listing and `yard_owner_pass` Entitlement are configured.
- [ ] Production RVS endpoint is deployed, healthy, and configured with the private shared secret.
- [ ] GitHub `AMAZON_RVS_URL` variable is set to that endpoint.
- [ ] Permanent signing secrets are configured and signing-key compatibility is confirmed.
- [ ] Final signed APK/AAB is built from the intended main commit and its hash recorded.
- [ ] Physical Fire tablet QA or owner-approved Live App Testing is complete.
- [ ] Listing assets, privacy policy, support contact, ratings, and declarations are verified.
- [ ] Account owner explicitly approves and performs submission.

Until then, keep the release classified as **in preparation**, not upload-ready or submitted.
