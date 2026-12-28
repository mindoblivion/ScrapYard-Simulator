# Release checklist — Scrap Yard Simulator on Google Play

**Tester operations:** use [`CLOSED_TEST_FIELD_KIT.md`](CLOSED_TEST_FIELD_KIT.md) for the 12-person roster, opt-in continuity, 14-day schedule and bug-report workflow. Do not start the clock before Walter's explicit publication authorization.

> **Live status (Dec 27, 2026):** The authoritative checklist is [`TEST_READINESS_BOARD.md`](TEST_READINESS_BOARD.md). Latest main application source SHA `d2a22dcae23be22f7c2fa76e709d72eb00c17066` passed CI [run 52190507001](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52190507001): 52 test files / 649 web tests, TypeScript, production Vite build, zero npm vulnerabilities, Android Kotlin compile and JVM tests. Android release rehearsal [run 52190507062](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52190507062) passed at versionCode 200 using a disposable key; it is **NOT FOR PLAY**. Production signing/AAB upload were skipped. PR #141's added regression test fails on both workflows with an unexplained $80 cash delta after restore/repeated sale; it remains unmerged. No physical-device acceptance is verified.

Status reviewed December 27, 2026. Documentation-only main commit `34eff493e0e06cee6000ecab46cf29f495ad44ac` follows the validated application source SHA above; it changes only `WALTER-STEPS.md`. Main CI [52190507001](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52190507001) passed: 52 test files / 649 web tests, TypeScript, production Vite build, zero npm vulnerabilities, Android Kotlin compilation and JVM tests. Release rehearsal [52190507062](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52190507062) passed packaging/R8/16 KB checks at versionName `2.0` / versionCode `200`, using a throwaway key. The production upload-key secrets were absent, so production signing and Play AAB upload were skipped; its rehearsal APK is **NOT FOR PLAY**. CI does not complete physical-device, production-signing or Play Console tasks. PR #141 is not merged: its test fails at the post-restore repeated-sale assertion (expected cash 592.5, received 672.5); do not weaken the assertion until the $80 delta is explained. ✅ = repo-verified, 🧑 = owner/device/Console action.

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
   - `UPLOAD_CERT_SHA256` = SHA-256 fingerprint for alias `upload`; obtain it with `keytool -list -v -keystore my-upload-key.jks -alias upload` and copy the `SHA256:` value. The workflow compares the built AAB signer to this value and refuses to upload an artifact if it differs.
3. Run **Actions → Android release build → Run workflow**. Leave `version_code` **blank**
   (defaults to workflow run number + 100; check that it exceeds the last Play upload) or set it explicitly higher than
   the last upload. `version_name` blank = the `gradle.properties` default (currently `2.0`); a `v*` tag uses the tag without its leading `v` unless an explicit input overrides it.
   Download the `scrapyard-release-aab-*` artifact (production-signed AAB + release APK + R8 mapping; keep all three). Use the signed release APK for physical-device acceptance; upload only the AAB to Play.
4. In Play Console, when you upload the first AAB, accept **Play App Signing** (Google keeps the app
   signing key; your key above is only the upload key). If the upload key is ever lost, request an
   upload-key reset in Play Console.

Without the secrets the workflow builds a **debug APK** and a minified **release rehearsal APK** signed with a disposable key. The rehearsal APK is uploaded separately as `scrapyard-release-rehearsal-NOT-FOR-PLAY-*` for disposable-device smoke testing only; it cannot update a production-key install and must never be uploaded to Play. Once production secrets are configured, the release artifact contains the production-signed AAB and matching release APK.

## 3. Version codes ✅
`versionCode` comes from the workflow input (default: workflow run number + 100) or `-PVERSION_CODE=`. The latest recorded Android release rehearsal was run number 172 and built **versionCode 272** (default versionName 2.0) with a disposable key; it is NOT-FOR-PLAY. This is the latest CI rehearsal code, not proof of the last version uploaded to Play. Before each Play upload, check the current Play Console version code and set `version_code` explicitly to a higher value if needed.

## 4. Target API ✅
`targetSdk = 36` (Android 16), `compileSdk 37.1`, `minSdk 24`. Google Play requires new apps and updates to target
API 36 from Aug 31, 2026; this project already meets the current requirement.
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
  GitHub Pages, both verified HTTP 200 on Dec 11, 2026; last updated Dec 11, 2026). Paste the English
  URL into Play Console → App content → Privacy policy (Spanish listing may use the /es/ URL).
- `play/PRIVACY_POLICY.md` + `play/PRIVACY_POLICY_ES.md` mirror the published pages and are bundled
  in-app (Settings → About, shown per selected language). If you edit one, update the other.
- Developer Phatass; the policy/listing/in-app contact address is phatass731@gmail.com (synced
  Dec 11, 2026 re-audit — older docs said mindoblivion101@gmail.com).

## 9. Pre-launch checks — repository verified / owner pending

**Latest automated evidence:** Main CI [run 52188259819](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52188259819) passed 52 files / 649 tests, TypeScript and Vite production build, listing/privacy checks, zero npm vulnerabilities, Android Kotlin compile and JVM test task. Asset CI [run 52188259732](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52188259732) passed. Android release workflow [run 52188259777](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52188259777) passed throwaway-key release rehearsal, AAB signature integrity, R8 bridge/Billing preservation and 16 KB alignment at versionCode 272. Production AAB signing and upload were skipped because the four production signing secrets are absent; the release rehearsal APK is **NOT FOR PLAY**. A production-signed AAB still requires the owner's four upload-key secrets. See [`DEVICE-ACCEPTANCE.md`](DEVICE-ACCEPTANCE.md) for the physical test matrix. Automated CI does not replace a production-signed device test.


- ✅ No ads/analytics SDKs. Declared permissions: VIBRATE + Billing; Play Billing's transport library also
  merges in INTERNET + ACCESS_NETWORK_STATE (disclosed in the privacy policy, unused by the game).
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
- ✅ License ledger completed: title/badge/icon art rows and transitive ieee754 (BSD-3-Clause).
  Current 2026-12-27 lockfile sweep is recorded in `web/ASSETS_LICENSES.md` (113 locked
  packages; 22 non-dev entries: 20× MIT + 1× ISC + 1× BSD-3-Clause). Dev-only packages
  include MPL-2.0 but none ship; Blender GPL remains tool-only. In-app license list mirrors
  the shipped license families.
- ✅ Privacy URL written out in both listings + data-safety doc (unchanged:
  https://mindoblivion.github.io/scrapyard-privacy/); Android-backup nuance documented in
  `DATA_SAFETY.md`. `play/PRIVACY_POLICY.md` itself was **not** edited, so it stays identical to the
  live page.
- 🧑 Still Walter/Console: create+activate `yard_owner_pass` at USD 4.99, license testers, and the
  §6 buy/restore/refund/pending device tests (add: airplane-mode open of the pass card shows
  "price unavailable" with Buy disabled; Restore from Settings → About shows its result).


## 13. Upcoming Play technical-quality requirements (Feb 15, 2027)
- 🧑 After publishing, monitor Android vitals' rolling 7-day P90 memory metrics (Anonymous RSS + Swap and bitmap memory) across supported RAM tiers. No production vitals data exists before release.
- ✅ Current CI release APK DEX payload is approximately 1.53 MB, well below the 50 MB DEX threshold that triggers the 25% obfuscation/optimization/shrinking metrics for games. Recheck the production-signed AAB in Play Console App Bundle Explorer before upload.
- 🧑 Physical-device profiling on the Galaxy S24 and the declared low-end device floor remains required; record peak memory, background bitmap retention, thermal state and frame pacing in `DEVICE-ACCEPTANCE.md`.
## RC hardening — status reconciled December 27, 2026
- [x] Bundle/mobile-invariant test exists and is included in the passing main CI suite (`mobileBundleHardening.test.ts`; source CI run 52190507001 on SHA `d2a22dcae23be22f7c2fa76e709d72eb00c17066`).
- [x] Dependabot #136–#140 inspected and triaged: all held unmerged pending current-base validation; #139 broad web dependency group and #140 major icon-library update deferred during candidate freeze; #137/#138 require fresh Android validation; #136 checkout action bump is non-blocking. See the readiness board for exact findings.
- [ ] Genuine current-candidate screenshots captured on a physical device; existing captures contain stale clock and inconsistent paid/free entitlement states (Walter device gate).
- [x] `GLB_MACHINES_ENABLED=true` on current main. Each procedural station remains visible until its GLB loads and passes bounds validation; a 404, load failure or degenerate bounds keeps the procedural fallback. Physical-device visual, interaction and performance verdict for the Blender GLBs remains Walter's open gate.
- [ ] IAP `yard_owner_pass` active at USD 4.99 in Play Console; player-facing price must come from Play's localized `formattedPrice`.
- [ ] Production-signed AAB from Walter's upload key; device acceptance on recent and lower-end devices.
- [ ] Data Safety purchase-history declaration reconciled against the final AAB and current Play Console before submission.
