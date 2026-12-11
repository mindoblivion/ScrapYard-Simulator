# Release checklist — Scrap Yard Simulator on Google Play

Status of each item as of the `play-release` merge (Dec 3, 2026). ✅ = done in the repo, 🧑 = Walter
must do it in a console or on his machine.

## 1. Package name ✅
- `APP_ID=com.mindoblivion.scrapyard` in `gradle.properties` (decided Dec 3, 2026). Permanent once the
  first bundle is uploaded to Play Console; matches the Kotlin namespace.

## 2. Upload key + Play App Signing — deferred until upload time
No signing keys or GitHub signing secrets are to be created or configured during development. This is intentional. The CI workflow continues to build and verify with a temporary key, but it does not publish a release AAB artifact until the real upload key is configured.

When Walter is ready to upload:
1. Create an upload key (alias must be `upload`, it is fixed in `app/build.gradle.kts`):
   ```
   keytool -genkeypair -v -keystore my-upload-key.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
   ```
   Back it up somewhere safe (password manager + offline copy). Never commit it (`*.jks` stays local).
2. Add GitHub secrets (repo → Settings → Secrets and variables → Actions):
   - `KEYSTORE_BASE64` = `base64 -w0 my-upload-key.jks`
   - `STORE_PASSWORD`, `KEY_PASSWORD`
3. Run **Actions → Android release build → Run workflow**. Leave `version_code` **blank**
   (defaults to run number + 100, always increasing) or always set it explicitly higher than
   the last upload — don't mix the two. `version_name` blank = `2.0` (current `DEFAULT_VERSION_NAME` in `gradle.properties`).
   Download the `scrapyard-release-aab-*` artifact (AAB + R8 mapping; keep both).
4. In Play Console, when you upload the first AAB, accept **Play App Signing** (Google keeps the app
   signing key; your key above is only the upload key). If the upload key is ever lost, request an
   upload-key reset in Play Console.

Without the secrets the workflow still builds and tests a **debug APK** ✅ (for sideload testing only;
Play will not accept a debug build).

## 3. Version codes ✅
`versionCode` comes from the workflow input (default: run number + 100) or `-PVERSION_CODE=`.
Every upload must use a higher number than the last one.

## 4. Target API ✅
`targetSdk = 36` (Android 16), `compileSdk 36.1`, `minSdk 24`. Play requires new apps/updates to target
API 35+ from Aug 31, 2025, and API 36 is expected to be required from Aug 31, 2026 — already met.
Play Billing Library **8.3.0** meets the "Billing Library 8 or later" requirement. (9.1.0 is out; upgrading is a
version bump in `gradle/libs.versions.toml`.)

## 5. Create the app in Play Console 🧑
- App name "Scrap Yard Simulator", default language English (US), **Game**, **Free**, declarations.
- Fill **App content**: privacy policy URL, ads = No, app access = no restrictions, content rating
  (`CONTENT_RATING.md`), target audience 13+, data safety (`DATA_SAFETY.md`), advertising ID = No,
  financial features = none.
- Fill the **Main store listing** from `STORE_LISTING.md` and upload the art in `play/assets/`.

## 6. Create the in-app product 🧑
Monetize → Products → In-app products (needs a payments profile and an uploaded build that includes the
Billing Library — upload to the internal or closed track first):
- Product ID **`yard_owner_pass`**, one-time, set the price (suggested $4.99), activate it.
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
- Live at **https://mindoblivion.github.io/scrapyard-privacy/** (public repo `mindoblivion/scrapyard-privacy`,
  GitHub Pages, verified HTTP 200 on Dec 7, 2026). Paste this URL into Play Console → App content → Privacy policy.
- `play/PRIVACY_POLICY.md` here is kept identical to the published page (last updated Dec 6, 2026). If you
  edit one, update the other.
- The policy's contact address is mindoblivion101@gmail.com.

## 9. Pre-launch checks ✅ / 🧑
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
