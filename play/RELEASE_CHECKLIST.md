# Release checklist — Scrap Yard Simulator on Google Play

Status reviewed December 13, 2026. Latest standard CI [run 49076949260](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49076949260) passed Android compilation and web validation. Latest Android release rehearsal [run 49076949233](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49076949233) passed web tests, debug APK, minified disposable-key release APK, R8 bridge verification and 16 KB checks at main source commit `a5466fd6`, versionName 2.0 / versionCode 151 (workflow run #51 uses run number + 100). Device-QA rehearsal artifact [16660990524](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49076949233/artifacts/16660990524), debug APK [16660786793](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49076949233/artifacts/16660786793), and R8 mapping [16660472794](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49076949233/artifacts/16660472794) are disposable-key / CI artifacts and NOT FOR PLAY; the production AAB was not produced because owner signing secrets are absent. Data Safety collection/encryption/deletion remain pending until Play Billing Purchase history and Android Auto Backup classifications are confirmed. CI success does not complete physical-device, production-signing or Play Console tasks. ✅ = repo-verified, 🧑 = owner/device/Console action.

## 1. Package name ✅
- `APP_ID=com.mindoblivion.scrapyard` in `gradle.properties` (decided Dec 3, 2026). Permanent once the
  first bundle is uploaded to Play Console; matches the Kotlin namespace.

## 2. Upload key + Play App Signing 🧑

**Current gate:** main CI built/tested source but did not prove a production-signed AAB. The release workflow produces the Play AAB only when all four real upload-key secrets are present, including the expected SHA-256 certificate fingerprint. A throwaway-key or debug artifact is never a Play upload.
1. Create an upload key (alias must be `upload`, it is fixed in `app/build.gradle.kts`):
   ```
   keytool -genkeypair -v -keystore my-upload-key.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
   ```
   Back it up somewhere safe (password manager + offline copy). Never commit it (`*.jks` stays local).
2. Add GitHub secrets (repo → Settings → Secrets and variables → Actions):
   - `KEYSTORE_BASE64` = `base64 -w0 my-upload-key.jks`
   - `STORE_PASSWORD`, `KEY_PASSWORD`
   - `UPLOAD_CERT_SHA256` = SHA-256 fingerprint for alias `upload`; obtain it with `keytool -list -v -keystore my-upload-key.jks -alias upload` and copy the `SHA256:` value. The workflow compares both the built AAB and release APK signer fingerprints to this value and refuses to upload an artifact if either differs.
3. Run **Actions → Android release build → Run workflow**. Leave `version_code` **blank**
   (defaults to workflow run number + 100; check that it exceeds the last Play upload) or set it explicitly higher than
   the last upload. `version_name` blank = `2.0` default from `gradle.properties`.
   Download the `scrapyard-release-aab-*` artifact (production-signed AAB + release APK + R8 mapping; keep all three). Use the signed release APK for physical-device acceptance; upload only the AAB to Play.
If an AAB already exists outside Actions, do not assume it is production-signed: verify its signer with `keytool -printcert -jarfile existing.aab` and compare the SHA-256 fingerprint with the owner-confirmed upload certificate; also confirm its package ID and versionCode exceed the Play Console values. A disposable CI/rehearsal AAB must never be uploaded.

4. In Play Console, when you upload the first AAB, accept **Play App Signing** (Google keeps the app
   signing key; your key above is only the upload key). If the upload key is ever lost, request an
   upload-key reset in Play Console.

Without the secrets the workflow builds a **debug APK** and a minified **release rehearsal APK** signed with a disposable key. The rehearsal APK is uploaded separately as `scrapyard-release-rehearsal-NOT-FOR-PLAY-*` for disposable-device smoke testing only; it cannot update a production-key install and must never be uploaded to Play. Once production secrets are configured, the release artifact contains the production-signed AAB and matching release APK.

## 3. Version codes ✅
`versionCode` comes from the workflow input (default: workflow run number + 100) or `-PVERSION_CODE=`. The default increases with workflow runs but is not guaranteed to exceed a previously uploaded manually chosen code. Before each Play upload, check the current Play Console version code and set `version_code` explicitly to a higher value if needed.

## 4. Target API ✅
`targetSdk = 36` (Android 16), `compileSdk 36.1`, `minSdk 24`. Play requires new apps/updates to target
API 35+ from Aug 31, 2025, and API 36 is expected to be required from Aug 31, 2026 — already met.
Play Billing Library is pinned to **9.2.1** in `gradle/libs.versions.toml`.

## 5. Create the app in Play Console 🧑
- App name "Scrap Yard Simulator", default language English (US), **Game**, **Free**, declarations.
- Fill **App content**: privacy policy URL, ads = No, app access = no restrictions, content rating
  (`CONTENT_RATING.md`), target audience 13+, data safety (`DATA_SAFETY.md`), advertising ID = No,
  financial features = none (not a financial-services app). **Do not submit the current Data Safety `No collection` proposal until the Billing Library / Financial info → Purchase history question is reviewed against Google's current guidance; see `DATA_SAFETY.md`.**
- Fill the **Main store listing** from `STORE_LISTING.md` and upload the art in `play/assets/`.

## 6. Create the in-app product 🧑
Monetize → Products → In-app products (needs a payments profile and an uploaded build that includes the
Billing Library — upload to the internal or closed track first):
- Product ID **`yard_owner_pass`**, one-time, set the price to **USD 4.99 exactly** (screenshot 04 shows $4.99; a different price means retaking that screenshot), activate it.
- Add yourself and testers as **license testers** (Settings → License testing) to buy with test cards.
- Test: buy, close/reopen the app (still owned), refund in Order management (pass disappears on next
  resume), "Slow test card, approves after a few minutes" (shows *Payment pending*, unlocks later),
  and Restore Purchases on a second device.

## 7. Closed testing: 12 testers for 14 days (personal accounts created after Nov 13, 2023) 🧑
- Personal developer accounts must run a **closed test with at least 12 testers who stay opted in for
  14 continuous days** before **Production** access can be requested.
- Create a closed testing track, upload the AAB, add a Google Group or email list of 12+ testers, share
  the opt-in link, and keep them opted in for 14 days. Collect feedback.
- Then apply for production access (Dashboard → "Apply for production") and answer the questions about
  the test.

## 8. Privacy policy URL ✅
- Live at **https://mindoblivion.github.io/scrapyard-privacy/** and Spanish
  **https://mindoblivion.github.io/scrapyard-privacy/es/** (public repo `mindoblivion/scrapyard-privacy`,
  GitHub Pages; latest deployment run 49042136902 passed on Dec 12, 2026 and both source pages were updated that day. Recheck the public URLs in a browser after deployment.). Paste the English
  URL into Play Console → App content → Privacy policy (Spanish listing may use the /es/ URL).
- `play/PRIVACY_POLICY.md` + `play/PRIVACY_POLICY_ES.md` mirror the published pages and are bundled
  in-app (Settings → About, shown per selected language). If you edit one, update the other.
- Developer Phatass; the policy/listing/in-app contact address is phatass731@gmail.com (synced
  Dec 11, 2026 re-audit — older docs said mindoblivion101@gmail.com).

## 9. Pre-launch checks — repository verified / owner pending

**Latest automated evidence:** standard CI [run 49073547775](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49073547775) passed web validation plus Android compile/JVM tests on current `main`. Android release rehearsal [run 49073547840](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49073547840) passed the minified release build, disposable signer verification, R8 JS bridge/Billing retention and 16 KB native alignment at versionName 2.0 / versionCode 142. Device-QA APK artifact [16658752052](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49073547840/artifacts/16658752052) is disposable-key only and **NOT FOR PLAY**; the production AAB was not produced because the four owner signing secrets are absent. The Data Safety worksheet now marks collection/encryption/deletion answers pending until Billing Purchase history and Android Auto Backup classification are resolved. See [`DEVICE-ACCEPTANCE.md`](DEVICE-ACCEPTANCE.md) for the physical test matrix. Automated CI does not replace production-signed device acceptance.


- ✅ No ads/analytics SDKs. Declared permissions: VIBRATE + Billing; Play Billing also
  merges INTERNET + ACCESS_NETWORK_STATE (disclosed in the privacy policy, unused by the game).
- ✅ Landscape game (`sensorLandscape`), edge-to-edge with safe-area insets.
- ✅ Back button: closes the top sheet → pause → "Leave the yard?" confirm.
- ✅ Autosave on background (onPause) and two rotating save copies per slot.
- 🧑 Look at the Pre-launch report after the first closed-test upload (crashes, ANRs, accessibility).
- 🧑 Test on one low-end phone (Graphics → Low, 30 FPS) and one recent phone.

## 10. Production rollout 🧑
Start with a staged rollout (e.g. 20%), watch Android vitals (crash rate < 1.09%, ANR < 0.47%), then 100%.

## 11. Policy audit notes (Dec 8, 2026)
- ✅ IAP: Play Billing only (no external payment links anywhere); in-app price is Play's
  localized `formattedPrice` — the buy button stays disabled on Android until Play returns
  a price. One-time, non-consumable, non-random; acknowledge + pending + restore handled.
- 🧑 Screenshot 04 shows $4.99: set the product price to $4.99 or retake that screenshot
  before submitting (listing art must match the real price).
- ✅ No ads, no advertising ID, no analytics/crash SDKs, no accounts (account-deletion
  form N/A; in-app "New Yard"/erase + uninstall delete local data).
- ✅ No gambling/simulated gambling, no loot boxes or paid chance: market/customer
  randomness is free gameplay, never sold; simulated-gambling declaration = No.
- ✅ Target audience 13+ (not Families); content rating Everyone expected with IAP declared.
- ✅ WebView navigation locked to bundled assets, so the JS billing/save bridge can never
  be reached by a remote page; no external links in the game.
- Listing accuracy: no real-money earnings claim, no controller claim (keyboard only) —
  guarded by `play/check_listing.py`.

## 12. Policy/IAP/license swarm pass (Dec 11, 2026)
- ✅ Price gate hardened at three layers: buy button disabled on Android until Play returns
  `formattedPrice`; `purchaseYardOwnerPass()` refuses to call the bridge without a price;
  `BillingManager.launchPurchase()` refuses to launch Play's flow without a price. Native state
  JSON always carries `price` (explicit null clears stale values), and a new explicit
  `authoritative` flag ensures only a complete successful owned-purchases query can revoke a
  cached pass; a purchase-flow callback cannot revoke it. A failed product lookup or Billing
  disconnect clears the stale price and re-gates Buy. Restore re-queries product details whenever
  no usable price is held. Seven web reducer regression tests cover grant, pending, refund, cache,
  unrelated products, null price and non-authoritative updates.
- ✅ Billing status messages are localized EN/ES (`pass.msg.*`); raw Play `debugMessage` text is no
  longer sent to the WebView or shown to players. Restore Purchases in Settings → About now shows
  its result and disables while busy (previously silent there).
- ✅ WebView navigation lock also checks the scheme (`https` + bundled-asset host only).
- ✅ License ledger completed: title/badge/icon art rows, transitive ieee754 (BSD-3-Clause) and
  tslib (0BSD), 2026-12-11 lockfile sweep (shipped: MIT/ISC/BSD/0BSD only; no NC/GPL/MPL shipped;
  Blender GPL and dev deps are tool-only). In-app license list mirrors the shipped rows.
- ✅ Privacy URL written out in both listings + data-safety doc (unchanged:
  https://mindoblivion.github.io/scrapyard-privacy/); Android-backup nuance documented in
  `DATA_SAFETY.md`. `play/PRIVACY_POLICY.md` itself was **not** edited, so it stays identical to the
  live page.
- 🧑 Still Walter/Console: create+activate `yard_owner_pass` at USD 4.99, license testers, and the
  §6 buy/restore/refund/pending device tests (add: airplane-mode open of the pass card shows
  "price unavailable" with Buy disabled; Restore from Settings → About shows its result).
