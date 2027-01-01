# Scrap Yard Simulator: Amazon Appstore (Fire tablets) release, v1.0

Prepared Thu 2026-12-31 around 3:30 PM EST, for Walter (developer "mindoblivion" / Phat Studios, mindoblivion101@gmail.com).
Package `com.mindoblivion.scrapyard`. Amazon flavor: Yard Owner Pass hidden, no in-app purchases (IAP) in v1.0.

> Historical prelaunch checklist. The current Amazon build remains free with no IAP; use
> [`docs/AMAZON_APPSTORE.md`](../docs/AMAZON_APPSTORE.md) for current implementation and build guidance.

**Goal tonight:** submitted for review before 2027-01-01 00:00 EST. Amazon reviews the app before it goes live. That usually takes a few days, and Amazon says to contact them only after 6 days in review ([S5]), so the app will **not** be live tonight.

Paste-ready text for every field: `dist/AMAZON_LISTING.txt`. Every Amazon fact below has a source tag [S#]. All sources were read on 2026-12-31 (list at the bottom).

---

## 0. What's ready and what only Walter can do

| Item | Status | Who |
|---|---|---|
| Listing text (title, short/long description, bullets, keywords, testing notes) | Ready in `dist/AMAZON_LISTING.txt` | Done |
| Content rating answers, target audience, privacy answer | Ready (section 3, Step 4) | Done |
| Icons 114×114 and 512×512, transparent PNG | Ready: `dist/store/amazon/amazon_icon_114x114.png`, `amazon_icon_512x512.png` (checked: correct sizes, RGBA) | Done |
| Promo image 1024×500 (optional) | Ready: `repo/play/assets/feature_graphic_1024x500.png` (has the title, text sits about 57 px from the edge) | Done |
| Fire tablet screenshots (3–10) | **Being made** by store-assets in `dist/store/` (look for `dist/store/amazon/*screenshot*` or similar). Fallback in section 4 | store-assets |
| Amazon APK `ScrapYard-amazon-release-<sha>.apk` | **Being built** by the amazon-flavor agent. versionCode/versionName planned 200 / 2.0, not final yet (`dist/amazon_build_facts.md`) | amazon-flavor agent |
| Privacy policy page | Live at https://mindoblivion.github.io/scrapyard-privacy/ (updated Dec 31, 2026; already covers a Fire tablet edition) | Done |
| Amazon developer account: sign-up, phone/OTP, legal name, address, signing the Developer Services Agreement | Not done | **Walter only** |
| **Customer-facing business name** (cannot be changed after you click Agree, except through a support case [S2]) | Pick one: "Phat Studios" (my suggestion) or "mindoblivion" | **Walter only** |
| Identity verification with photos of a government ID, if Amazon shows the banner | Not done | **Walter only** |
| Two-step verification, payment/bank info, tax interview | **Not needed for v1.0** (free app, no IAP). Needed before v1.1 | Walter, later |
| Testing on a real Fire tablet | Amazon lists a physical device as a submission requirement [S1]. No Fire tablet is in the workspace; nothing has been tested on Fire hardware | **Walter** (or testers through Live App Testing) |
| Pressing **Submit for review** | Not done | **Walter only** |

---

## 1. Facts that shape tonight (sources checked 2026-12-31)

- **The Appstore is on Amazon devices only.** Amazon ended the Appstore on non-Amazon Android phones and tablets on Aug 20, 2025. Developers can no longer submit or update apps for Android mobile devices [S14][S15]. So "non-Amazon Android: no" happens automatically; there is no setting to untick.
- **Fire tablets are being replaced.** On Oct 8, 2026 Amazon launched "Alexa Tablets" that run Android with Google Play. Fire tablets are being phased out, and Amazon promised at least four years of support after the last one is sold [S16][S17]. Our Appstore audience is the existing Fire tablet owners. Owners of the new Alexa Tablets will get the game from the **Play** listing.
- **Account sign-up is free** ("register for a developer account (it's free)") [S1].
- **The submission flow changed Nov 16, 2026 to release tracks** [S13]. There are now two parts [S1]:
  - **App Setup:** General Information, Store Listing Information, Pricing and Availability, Policies and Compliance.
  - **Release Tracks:** upload the APK, choose devices, set the release date, add testing notes, then Submit for review.
  The old tab names (App Information, Availability & Pricing, Description, Images & Multimedia, Content Rating, Binary Files) were folded into these sections. The section names below are the current ones.
- **Binary requirements** [S7][S9]:
  - Fire OS accepts an APK or AAB.
  - `versionName` is required and must be under 50 characters.
  - `versionCode` must go up with every update.
  - Amazon **strips your signature and re-signs** the app with a per-account Amazon key.
  - The APK must be zip-aligned (an Android Studio or Gradle release build already is).
  - Maximum size is 2.5 GB, with a warning above 50 MB.
  - Minimum targetSdk is 30 for Fire OS 8, 28 for Fire OS 7, 34 for Fire OS 14 and 36 for Fire OS 16.
  - Our build: minSdk 24, targetSdk 36, so it passes. It has no native libraries, so the 64-bit rule does not apply (`dist/amazon_build_facts.md`).

---

## 2. Before you start (5 min)

1. Have ready: a government photo ID (driver's license or passport), your phone for one-time codes, and your mailing address (used for verification, taxes and payouts [S2]).
2. Decide the **customer-facing business name**. It is permanent. Suggested: **Phat Studios**.
   - Heads-up: the live privacy policy and the Play docs name the developer "Phatass" with contact phatass731@gmail.com, but this brief uses mindoblivion101@gmail.com.
   - Amazon will not block v1.0 over this, because the app collects no data. Still, line the policy page up with whatever name you pick, soon.
3. Check that `dist/` has the APK and that `dist/store/` has the screenshots. If they are not there yet, you can do Steps A–E now and upload the APK and screenshots last.

---

## 3. Walter's steps tonight, in order

Rough total: **75–110 min of clicking**, plus waiting time if Amazon asks for identity verification.

### Step A: Create the Amazon developer account (15–20 min) [S2][S1]
1. Go to https://developer.amazon.com, click **Sign In**, then **Create your Amazon Developer account**.
   - If you already have an Amazon.com shopping account, you can sign in with it instead. The developer account is then tied to that email.
   - **Amazon sends all review email only to the account owner's email** [S7]. Use an inbox you check (mindoblivion101@gmail.com).
2. Enter your name, email and password, then the one-time code from your email. If asked, add and verify a mobile number.
3. On **Developer Registration**:
   - **Full legal name** exactly as it is on your ID. Include a middle name if your ID shows one, because identity checks fail on name mismatches [S3].
   - Primary email.
   - Country: United States.
   - Account type: **Sole Proprietorship**.
   - **Customer facing business name**: your choice from section 2.
   - Mailing address: your home address.
4. Read the **Amazon Developer Services Agreement**, then click **Agree and continue**.

### Step B: Identity verification, only if a banner asks (5–15 min) [S3]
- Banner, then **Verify Identity**. Pick the ID type and issuing country, then upload front and back photos (JPEG or PNG; flat, sharp, no glare).
- Verification "takes a few minutes". You get 3 attempts. The name must match your Company Profile (**My Settings → Company Profile**).
- If verification fails, Amazon can block new submissions, so take clear photos.

### Step C: Payments and tax: skip tonight (0 min) [S4][S6]
- Tax interview: required only if you earn money from the app (a paid app, IAP or ads). v1.0 is free with no IAP.
- Pricing page: "If you charge money for your app, or if your app includes IAP, you must complete payment, banking, and tax information" [S6]. Not needed tonight.
- Do it before v1.1 (section 7).

### Step D: Create the app (3 min) [S1]
- **Dashboard → Amazon Appstore widget → Add a New App**. On the **New App Submission** page, fill:
  - **App title:** `Scrap Yard Simulator`
  - **App SKU:** `com.mindoblivion.scrapyard`
  - **Category:** **Games → Simulation**
- Click **Save**. The App Setup sidebar then appears.

### Step E: App Setup → General Information (3 min) [S5a]
| Field | Value |
|---|---|
| App title | Scrap Yard Simulator (shown only in the console) |
| App SKU | com.mindoblivion.scrapyard (your own tracking ID, up to 150 characters) |
| App category | Games → Simulation (closest match if the label differs) |
| Language support | English, Spanish (the game has both) |
| Customer support email | mindoblivion101@gmail.com |
| Customer support phone | optional; leave blank unless the console requires it |
| Customer support website | https://mindoblivion.github.io/scrapyard-privacy/ |

### Step F: App Setup → Store Listing Information (15–20 min) [S5b]
Copy each field from `AMAZON_LISTING.txt`.

| Field | Limit (Amazon) | Ours |
|---|---|---|
| Display title | short | `Scrap Yard Simulator` (20 chars, matches the in-app name) |
| Short description | 1,200 English characters; line breaks are removed | 592 chars, one paragraph |
| Long description | 4,000 characters, plain text, **no HTML** ("will fail testing") | 1,829 chars |
| Product feature bullets | 3–5, one per line | 5 |
| Keywords | optional, comma-separated | 15 terms |

The text was adapted from `play/STORE_LISTING.md` (origin/main). The Yard Owner Pass section and every Google Play mention were removed, because the Amazon v1.0 build has no IAP and no Play references (`amazon_build_facts.md`). It does not mention Fire or Kindle by name, so it stays clear of Amazon's trademark rules.

**Assets → Fire Tablet tab** [S5b]:
| Asset | Amazon spec | File to upload |
|---|---|---|
| Small icon | 114×114 PNG (transparent), required | `dist/store/amazon/amazon_icon_114x114.png` |
| Large icon | 512×512 PNG (transparent), required | `dist/store/amazon/amazon_icon_512x512.png` |
| Screenshots | **3–10**, PNG or JPEG, landscape or portrait. Allowed sizes: 800×480, 1024×600, 1280×720, 1280×800, 1920×1080, 1920×1200, 2560×1600. No photos of hands or devices, no other device types | Fire tablet screenshots from store-assets in `dist/store/` (fallback in section 4) |
| Promotional image | 1024×500 PNG or JPEG, optional. Must include the app name; no price; text at least 50 px from the edges | `repo/play/assets/feature_graphic_1024x500.png` |
| Video | optional; up to 5; 1080×720, at least 1200 kbps | skip tonight |

**Fire TV tab: leave empty.** We do not target Fire TV.

### Step G: App Setup → Pricing and Availability (3 min) [S6]
- **Pricing:** Free (the default).
- **Availability:** all countries (the default). Fine for an English/Spanish offline game.
- **Target audience:** tick **16–17 and 18+ only**. Do not tick child age groups.
  - Amazon's table: apps for ages 0–12 (or 13–15 in some marketplaces) must follow the Child-Directed App (COPPA) Policy. Apps "only intended for ages 16 and above" follow the general content policy [S6].
  - The privacy policy says the game is not directed at children. This choice is the target audience only; the content itself is suitable for everyone.

### Step H: App Setup → Policies and Compliance (10 min) [S8][S10]
**Content rating questionnaire.** Amazon's categories are below. Answer **None / No** to every row.

| Category | Answer | Why (checked against the game on origin/main) |
|---|---|---|
| Violence | None | Machines crush and melt only scrap and empty car shells. No people or animals are harmed. |
| Cartoon Violence | None | Same reason |
| Drugs | None | No drugs, alcohol or tobacco |
| Nudity | None | Workers are fully clothed |
| Sex | None | |
| Intolerance | None | |
| Profanity | None | |
| Academic | None | Not an educational app |
| Account creation or other personal info collected | No | No accounts or logins |
| Advertisements | No | No ads SDK |
| **Gambling** | **No** | Haggling with walk-in sellers, a daily "bulk lot" auction and an in-game loan all use **fictional in-game cash**. There is no real-money wagering, no loot boxes, no casino mechanics, and nothing to buy in v1.0. Amazon's gambling policy covers real-money gambling [S11]. A bulk lot can contain one "dirty" piece; that is a business risk inside the game, not a wager. |
| Location detection / LBS | No | No location permission |
| User-generated content / user-to-user communication | No | Single player, offline. Save export goes only to a file the player chooses. |

Content ratings for a published app can only be changed when you submit a new app file [S8].

**User data privacy:** "Does your app collect user data or transfer user data to third parties?" → **No**.
- Choosing No confirms that you collect and transfer nothing, and no per-type answers are needed [S10].
- This is true for v1.0: there are no accounts, ads, analytics or network calls, and saves stay on the device (`amazon_build_facts.md`). The build keeps the INTERNET permission, but the game itself never uses it.
- The privacy questionnaire must be completed for every new app; answering No completes it [S10].
- A privacy policy URL is mandatory only when you collect personal data [S8][S12]. If the console still shows a URL field, paste https://mindoblivion.github.io/scrapyard-privacy/.
- The live privacy policy now states that the Amazon Fire edition has no in-app purchases or billing SDK.

**IP documentation:** none needed. The worker models are Quaternius CC0 and the engine is MIT, credited in-game.

Wait for the green check on **App Setup** in the sidebar. You cannot submit without it [S1].

### Step I: Release Tracks → Create a release (Fire OS) (15–20 min) [S5]
1. **Release Tracks → Create a release → Fire OS.**
2. **Upload your app file:** drag in `dist/ScrapYard-amazon-release-<sha>.apk`. Use the newest one named in `dist/amazon_build_facts.md`.
3. Click **Manifest** on the uploaded file and check:
   - package `com.mindoblivion.scrapyard`
   - versionName 2.0 / versionCode 200 (or whatever the facts file finally says)
   - min SDK 24
   - permissions: VIBRATE, INTERNET
   - native platforms: none
   - **no** `com.android.vending.BILLING`
4. **Appstore certificate hashes:** shown at the top. Nothing to do. Amazon re-signs the app [S5][S7].
5. **Apply Amazon DRM?** → **No**. It is a free app, and DRM would only run the app for the signed-in buyer [S7].
6. **Supported devices → Edit supported devices:**
   - **Amazon Fire Tablets tab:** keep the tablets that are listed and selectable. The facts file expects these to pass: Fire HD 10 (2019, 2021, 2023), Fire HD 8 (2020, 2022, 2024), Fire 7 (2022), Fire Max 11 (2023).
     - **Untick the 1 GB / 1.5 GB tablets** (for example Fire 7 2019 and Fire HD 8 2018). A WebGL2 3D game is too heavy for them (`amazon_build_facts.md`).
   - **Amazon Fire TV tab:** **untick every device.**
   - **Amazon Automotive:** untick everything.
   - Belt and braces: **Manage rules → Add rule**:
     - `Device type` / `Excludes` / `Fire TV`
     - `Device type` / `Excludes` / `Amazon Automotive`
     - Optionally `RAM` / `Greater than equals to` / `2GB`
     These rules apply on top of the manifest, including to future devices [S5].
   - Fire TV will probably already show as unsupported: the manifest implies a touchscreen, and Fire TV needs `touchscreen required=false` [S9].
7. **Release date:** leave blank. The app then publishes as soon as it passes review, and going live takes "a few hours" after approval [S5].
8. **Testing instructions:** paste the block from `AMAZON_LISTING.txt`. It covers no login, the first-shift guide, the Back button behavior and that there is no IAP.
9. **Export compliance:** tick the certification box [S5].
10. Click **Submit for review**. Status goes **Submitted → In review → Approved → Live** [S5].
    - While the status is Submitted or In review, you can **Cancel Release** to edit.

**Target time:** submitted by 9:00 PM EST, leaving 3 hours of buffer before midnight.

### Step J: After you submit (2 min)
- Save the App ID and Release ID shown under Additional information [S8].
- Watch the account-owner inbox. Amazon emails you when the status changes: approved, more info needed (Pending action), or rejected [S5].

---

## 4. Files to upload, and the screenshot fallback

| What | Path |
|---|---|
| APK | `/workspace/scrapyard/dist/ScrapYard-amazon-release-<sha>.apk` (from the amazon-flavor agent; not in `dist/` yet as of this writing) |
| Icons | `/workspace/scrapyard/dist/store/amazon/amazon_icon_114x114.png`, `amazon_icon_512x512.png` |
| Screenshots | Fire tablet shots from store-assets in `/workspace/scrapyard/dist/store/` |
| Promo image | `/workspace/scrapyard/repo/play/assets/feature_graphic_1024x500.png` |

**If the Fire screenshots aren't ready by about 8:30 PM:** upload these Play captures. They are 1920×1080, which is an allowed Fire tablet size:
- `repo/play/assets/01_title_1920x1080.png`
- `02_yard_guide_1920x1080.png`
- `03_forklift_cab_1920x1080.png`
- `06_jobs_1920x1080.png`
- `07_crusher_area_1920x1080.png`

**Do not upload** `04_yard_owner_pass` (it shows the $4.99 Pass, which v1.0 hides) or `05_crane` (the crane is Pass-only and locked on Amazon). Amazon tests that "the app works as outlined in its description" [S5], and screenshots showing a purchase the build doesn't have invite a rejection.

---

## 5. Option: Live App Testing (LAT) before the public submission

Use LAT if you want testers on real Fire tablets first [S18][S19][S20][S21].
- **Set up testers:** **Tools & Services → Tester Management → Add new testers**. Upload a CSV (`email,first name,last name`) or add people one at a time, and put them in a group. Limits: 300 groups and **1,500 testers**. You can add yourself.
- **Create the test:** **My Apps → (app) → Live App Testing → Create new parallel test**. Upload the APK, fill the required fields (supported devices, title, category, icon, language, content rating, export compliance), pick tester groups, then **Submit Test**. You can run up to 5 tracks in parallel.
- **What testers get:** an email invite and install the app on their **Fire device**. Only invited testers can see it. The test isn't confidential, and feedback comes back through your own channel (email). You can manage testers only after the LAT app is published.
- **Going public:** **Promote to upcoming version** copies the LAT metadata into the real submission. You then add the fields LAT skips (long description, bullets, keywords, small icon, promo image, target audience, user data privacy, testing instructions) and submit.
- **Trade-off for tonight:** LAT delays the public submission until testing is done. Since the goal is "submitted before midnight", I suggest the **direct submission (Step I) tonight**. Use LAT for v1.1, where it is the documented way to test real Amazon IAP without charging testers [S19].

---

## 6. What happens in review [S5][S22]

- Amazon checks that the app:
  - works as described
  - doesn't impair the device
  - doesn't put customer data at risk
  - complies with the Program Materials License Agreement and the Content Policy
- Testing runs on a range of devices and may happen outside the US [S22].
- Common rejection triggers to double-check against the build (the facts file says each is handled):
  - mentions of other stores (no Google Play text on amazon)
  - the Back button exiting abruptly (handled)
  - crashes on launch on low-RAM tablets (untick the 1–1.5 GB devices)
  - an IAP shown that doesn't work (the Pass is hidden; owner items show "Coming soon")
- **Statuses:**
  - **Pending action:** Amazon emails what to fix; you fix it and resubmit the same version.
  - **Rejected:** you need a new version with versionCode above 200.
  - **Approved:** live a few hours later.
- **Honest timeline:**
  - Submitted tonight, Dec 31.
  - Review typically takes a few days. The New Year holiday may slow it.
  - If it's still "In review" after 6 days (around Jan 6), use Contact Us [S5].

---

## 7. v1.1: Amazon IAP for the Yard Owner Pass (later, not tonight)

1. **Payments and tax:**
   - **My Settings → Payments and Benefits:** add bank details. Two-step verification is required here [S2].
   - **My Settings → Tax Identity:** complete the US Royalty Tax Interview. Usually validated in minutes; occasionally 7–10 business days [S4].
2. **Create the IAP item:** **My Apps → (app) → In-App Items → Add Single IAP → Entitlement** [S23].
   - Title: `Yard Owner Pass`
   - SKU: **`yard_owner_pass`**. It is case-sensitive, must be unique across all your apps, and must match the code.
   - Description & Images: English (US) display title and description (from `AMAZON_LISTING.txt`). Optional 114/512 icons.
   - Pricing: charging = Yes, base price **USD 4.99**; let Amazon set the other marketplaces.
   - Click **Submit IAP**.
   - Amazon won't test the app until both the app and its IAP items are submitted. Submit IAP items before starting LAT [S23].
3. **Public key:** **Release Tracks → Additional information → View public key** and download `AppstoreAuthenticationKey.pem`. Put it at `app/src/amazon/assets/` [S8].
4. **Sandbox test with Amazon App Tester** on a Fire tablet [S23][S24]:
   - **In-App Items → Export Multiple IAPs → JSON**, then `adb push amazon.sdktester.json /sdcard/`.
   - `adb shell setprop debug.amazon.sandboxmode debug`
   - Test buy, cancel, restore after restart and reinstall, and refund/revoke.
   - Clear sandbox mode before the production build.
5. **Code:** branch `origin/feature/amazon-appstore-fire-tablet` (1e41c09, Dec 31) already integrates Appstore SDK 3.0.9 with SKU `yard_owner_pass`. QA logged bugs to fix before shipping (`dist/QA_AMAZON_BLOCKERS.md`):
   - **AMZ-1, critical:** the Pass is lost on resume.
   - AMZ-2: pending purchase state isn't shown.
   - AMZ-3: the "Google account" wording.
   - That branch's own doc notes that server-side Receipt Verification Service (RVS) checks are not implemented.
6. **Listing updates in the v1.1 submission:**
   - **User data privacy → Yes**: declare Purchase history, for App functionality, matching the Play Data safety form.
   - Keep the privacy URL.
   - Amazon automatically adds an IAP note to the short description [S5b].
   - Re-add the Pass section to the long description, with no hard-coded price. The app reads the localized price from `getProductData()` [S6].
   - Then use LAT (section 5) for a real-purchase test with no charges, and promote it to the upcoming version.

---

## 8. Open points and judgment calls

- **The APK and screenshots weren't in `dist/` when this was written.** The APK filename, final versionCode/versionName and upload-key SHA-256 are still PENDING in `amazon_build_facts.md`. Check that file before Step I.
- **Branch mismatch:** the brief names branch `amazon-flavor` (Pass hidden), but origin only has `feature/amazon-appstore-fire-tablet` (Amazon IAP). The facts file describes a Pass-hidden v1.0, and this document follows the facts file. **Submit only an APK built from the Pass-hidden flavor.**
- **AMAZON_PLAN.md** (`/workspace/scrapyard/AMAZON_PLAN.md`) did not exist when this was written, so it wasn't used.
- **No Fire hardware test has happened.** Amazon lists a physical device as a requirement [S1].
- **Developer name and contact mismatch:** "Phatass" / phatass731@gmail.com on the privacy page, versus Phat Studios / mindoblivion101@gmail.com here. Walter decides; the business name on Amazon is permanent.
- **Judgment calls:**
  - target audience 16+
  - DRM off
  - the RAM ≥ 2 GB rule
  - Gambling = No (fictional-cash haggling and auctions)
  - direct submission instead of LAT tonight

---

## Sources (all read 2026-12-31)
- [S1] Submit Your App to the Amazon Appstore (modified Nov 16, 2026): https://developer.amazon.com/docs/app-submission/submitting-apps-to-amazon-appstore
- [S2] Manage Your Amazon Developer Account and Permissions: https://developer.amazon.com/docs/app-submission/manage-account-and-permissions
- [S3] Identity Verification (modified May 13, 2026): https://developer.amazon.com/docs/app-submission/identity-verification
- [S4] Set Up Tax Forms for Your Account: https://developer.amazon.com/docs/reports-promo/setup-tax
- [S5] Step 5: Add Release Details (device targeting, rules, DRM, release date, testing instructions, approval process, statuses, 6-day note; modified Dec 17, 2026): https://developer.amazon.com/docs/app-submission/add-release-details
- [S5a] Step 1: Add General Information (Nov 16, 2026): https://developer.amazon.com/docs/app-submission/add-general-information
- [S5b] Step 2: Add Store Listing Information (description limits, image specs; Nov 16, 2026): https://developer.amazon.com/docs/app-submission/add-store-listing-information
- [S6] Step 3: Add Pricing and Availability Details (Nov 16, 2026): https://developer.amazon.com/docs/app-submission/add-pricing-and-availability-details
- [S7] Understanding Amazon Appstore Submission (versioning, 64-bit, zipalign, re-signing, DRM, size; Nov 16, 2026): https://developer.amazon.com/docs/app-submission/understanding-submission
- [S8] Step 4: Add Policy and Compliance Details (content rating categories, user data privacy, PEM; Dec 4, 2026): https://developer.amazon.com/docs/app-submission/add-policy-and-compliance-details
- [S9] Device Filtering and Compatibility on Fire OS (targetSdk minimums, touchscreen; Dec 17, 2026): https://developer.amazon.com/docs/app-submission/device-filtering-and-compatibility
- [S10] Amazon Appstore Privacy Labels: https://developer.amazon.com/docs/app-submission/appstore-privacy-labels
- [S11] Restricted Content Policy (real-money gambling): https://developer.amazon.com/docs/policy-center/restricted-content
- [S12] Privacy and Security Policy: https://developer.amazon.com/docs/policy-center/privacy-security
- [S13] App Submission Release Notes (Nov 16, 2026 release tracks; Aug 20, 2025 Android discontinued): https://developer.amazon.com/docs/app-submission/release-notes
- [S14] Amazon blog, Feb 20, 2025, "Upcoming changes to Amazon Appstore for Android devices": https://developer.amazon.com/apps-and-games/blogs/2025/02/upcoming-changes-to-amazon-appstore-for-android-devices-and-coins-program
- [S15] Amazon Developer Community, Aug 20, 2025 Q&A (only Amazon devices after Aug 20): https://community.amazondeveloper.com/t/whats-changed-as-of-aug-20-amazon-appstore-for-android-shutdown/16282
- [S16] About Amazon, Oct 8, 2026, Alexa Tablets: https://www.aboutamazon.com/news/devices/new-amazon-alexa-tablets-alexa-plus
- [S17] GeekWire, Oct 8, 2026 (Amazon spokesperson: Fire tablets keep working, at least 4 years of support): https://www.geekwire.com/2026/amazon-unveils-alexa-tablets-running-android-with-google-play-including-a-pro-model-aimed-at-work
- [S18] Get Started with Live App Testing (Dec 15, 2026): https://developer.amazon.com/docs/app-testing/live-app-testing-getting-started
- [S19] Live App Testing FAQ (1,500 testers, Fire devices, no charges for tester purchases): https://developer.amazon.com/docs/app-testing/live-app-testing-faq
- [S20] Manage Testers (300 groups / 1,500 testers, CSV format): https://developer.amazon.com/docs/app-testing/manage-testers
- [S21] Understanding Live App Testing (up to 5 parallel tests, promote): https://developer.amazon.com/docs/app-testing/live-app-testing-understanding
- [S22] App Submission FAQ (international testing, status emails): https://developer.amazon.com/docs/app-submission/faq-submission
- [S23] Create and Submit Single IAP items: https://developer.amazon.com/docs/in-app-purchasing/iap-create-and-submit-iap-items
- [S24] IAP Get Started (App Tester): https://developer.amazon.com/docs/in-app-purchasing/iap-get-started

Repo sources (read-only, origin/main e39483b): `play/STORE_LISTING.md`, `play/CONTENT_RATING.md`, `play/DATA_SAFETY.md`, `app/build.gradle.kts`, `app/src/main/AndroidManifest.xml`, `web/src/sim/yardOffice.ts`. Also used: `docs/AMAZON_APPSTORE.md` on `origin/feature/amazon-appstore-fire-tablet`, `dist/amazon_build_facts.md`, and `dist/QA_AMAZON_BLOCKERS.md`.
