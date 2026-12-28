# Scrap Yard Simulator — Walter's remaining steps (updated Dec 28, 2026)

Automated source checks now pass on source + test SHA `f330aff3d1e9baf6315937ce1c7ee90e2b30046d`:
62 test files / 693 web tests, TypeScript and production Vite builds, zero npm
vulnerabilities, Android Kotlin compilation/JVM tests, and WebView asset build.
See `play/TEST_READINESS_BOARD.md` and `play/DEVICE-ACCEPTANCE.md` for exact
run links. The latest completed release rehearsal (run #218, versionCode 318 / versionName 2.0)
passed with a disposable key and is **NOT FOR PLAY**. The debug APK, rehearsal APK
and R8 mapping artifacts were produced; production signing and AAB upload were
skipped because the owner-controlled production secrets are absent. Run #218 / versionCode 318 produced the debug APK, NOT-FOR-PLAY rehearsal APK and R8 mapping; production signing/AAB upload remained skipped. Production signing/AAB upload, physical device acceptance, Play Console review and tester operations remain open.
**Never send keystore passwords or the keystore file in chat, and never commit
them** (`.gitignore` already blocks `*.jks`/`*.keystore`).

## 1. Create the upload keystore (once, on your machine)

Needs a JDK (`keytool`). Alias **must** be `upload` — it's fixed in
`app/build.gradle.kts`:

```
keytool -genkeypair -v -keystore my-upload-key.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
```

- It asks for a **keystore password**, your name/org details (any values), then
  a **key password** for `upload` (can be same or different — record both).
- Save both passwords in your password manager. Back up `my-upload-key.jks`
  in two places (e.g. password-manager attachment + offline USB).
- This is only the *upload* key: Google holds the real app signing key
  (Play App Signing, step 4). If this key is lost, Play support can reset it.

## 2. Add the 4 GitHub secrets

Repo `mindoblivion/ScrapYard-Simulator` → **Settings → Secrets and variables →
Actions → New repository secret**. Exact names:

| Secret | Value |
|---|---|
| `KEYSTORE_BASE64` | base64 of `my-upload-key.jks` (below) |
| `STORE_PASSWORD` | keystore password from step 1 |
| `KEY_PASSWORD` | `upload` key password from step 1 |
| `UPLOAD_CERT_SHA256` | SHA-256 fingerprint of the `upload` certificate (below) |

Fingerprint (safe to share — it is not a secret):
`keytool -list -v -keystore my-upload-key.jks -alias upload` → copy the
`SHA256:` line. The workflow refuses to upload an AAB whose signer does not
match it, so a wrong keystore can never silently ship.

**Inspect the actual Play Console state before choosing the key or version code:**
Play Console → Test and release → App integrity → Upload key certificate, and
App bundle explorer / release history for the highest version code actually
uploaded. Do not assume the Console contains vc1/1.0.0, and do not treat any
CI rehearsal code as uploaded. If a bundle exists, use the matching upload
certificate or request an upload-key reset before building. If no bundle has
been uploaded, confirm the Console's actual next-code floor before selecting
the first upload code.

Base64, one line, copied straight to clipboard:

- macOS/Linux/Git Bash: `base64 -w0 my-upload-key.jks` (macOS: `base64 -i my-upload-key.jks | tr -d '\n'`)
- PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("my-upload-key.jks")) | Set-Clipboard`

All four or none: the workflow now **fails loudly** if only some are set
(it used to silently skip the AAB). With none set it still builds a debug APK
and verifies the release bundle with a throwaway key that is never uploaded.

## 3. Run the release workflow + download the AAB

**Actions → Android release build → Run workflow** (branch `main`).

- `version_code`: **`200`** is the proposed next Play upload code only if
  Play Console still confirms the highest uploaded code is `1`. Recent CI rehearsals used disposable signing keys at versionCodes `316`, `317` and `318`;
  they were never uploaded and do not change Play's accepted upload floor.
  They are also not suitable for updating a production-signed install. For
  this first owner-authorized upload, enter `200` explicitly after checking
  Console. For later uploads, use a code strictly higher than the last
  Play-uploaded code; do not assume a CI rehearsal code was uploaded.
- `version_name`: blank = `2.0` (gradle.properties default).
- When green, download artifact **`scrapyard-release-aab-<code>`** — contains
  the signed `.aab` + R8 `mapping.txt`. Keep both; note the code number.
- Also grab `scrapyard-debug-apk-<code>` if you want a sideload build
  (each run uses a fresh debug key, so uninstall any previous debug install
  first or Android will refuse the update).

## 4. Play Console — create the app (mindoblivion101@gmail.com)

- **Create app**: name `Scrap Yard Simulator`, default language English (US),
  **Game**, **Free**, accept declarations. Package name is locked to
  `com.mindoblivion.scrapyard` by the first AAB upload — permanent.
- **App content** forms, answers in `play/DATA_SAFETY.md` + `play/CONTENT_RATING.md`:
  privacy policy `https://mindoblivion.github.io/scrapyard-privacy/`,
  ads = **No**, app access = no restrictions, content rating questionnaire
  (Everyone expected, in-app purchases declared), target audience **13+**,
  data safety: follow `play/DATA_SAFETY.md` only after completing its
  billing-specific Purchase-history review; do not submit a no-data answer
  until the actual Billing SDK/data flow has been verified. Advertising ID =
  **No** only if confirmed by the manifest/SDK audit,
  financial features = none.
- **Main store listing**: paste title/short/full from `play/STORE_LISTING.md`,
  category **Simulation**, contact email phatass731@gmail.com (matches the
  privacy policy/listing); upload
  `play/assets/icon_512.png` and `feature_graphic_1024x500.png`. Do not reuse
  the old gameplay screenshots: the visual audit found stale HUD clocks and
  inconsistent Owner Pass states. Capture the current candidate on a real
  device using the eight-shot plan in `play/DEVICE-ACCEPTANCE.md`; use live
  localized Play pricing or price-neutral imagery. Add a **Spanish** listing
  from `play/STORE_LISTING_ES.md` and verify its text/art independently.

## 5. First upload = closed test (starts the 14-day clock)

- **Testing → Closed testing → Create track**, upload the AAB, and when
  prompted accept **Play App Signing** (Google generates the app signing key;
  your step-1 key stays the upload key).
- Add **12+ testers** (email list or Google Group), send the opt-in link.
  Personal accounts need 12 testers opted in for **14 continuous days**
  before you can apply for production access — start this as early as you
  can; the build can be updated during the test.
- Check the **pre-launch report** (crashes/ANRs/accessibility) after upload.
- Playtest on one low-end phone (Graphics → Low) and one recent phone —
  your fun gate. Install via the closed-track link, not the debug APK.

## 6. In-app product: Yard Owner Pass

Needs a payments profile and an uploaded build first (step 5 covers it).

- **Monetize → Products → In-app products → Create**: Product ID exactly
  **`yard_owner_pass`** (matches code; cannot be reused once created),
  one-time product, price **$4.99** suggested, then **Activate**.
- **Settings → License testing**: add yourself + testers (test cards, no charge).
- Verify: buy → pass unlocks 2nd save slot; kill/reopen → still owned;
  refund in Order management → pass gone on next resume; slow test card →
  "Payment pending" then unlocks; Restore Purchases on a second device.

## 7. Production

After 14 days: Dashboard → **Apply for production**, answer the test
questions, then staged rollout (e.g. 20% → 100%), watching Android vitals.
Every later upload: run the workflow again (blank version_code once run+100 exceeds 200, else explicit higher), upload the
new AAB to the track, keep its `mapping.txt`.
