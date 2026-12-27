# Play Console — Data safety answers

Section: **App content → Data safety**. This is a preparation worksheet, not a submitted declaration. The
build on `main` has no analytics, ads, account system or developer-operated backend; it uses Google Play
Billing for the one-time `yard_owner_pass`. The merged manifest contains INTERNET and
ACCESS_NETWORK_STATE, added transitively by Play Billing 9.2.1 (asserted in
`ExampleRobolectricTest`). The Data safety answers below were finalized 2026-12-20: because the app uses the Play
Billing Library and receives the pass purchase/ownership record, Purchase history is
declared as collected (not shared), even though there is no developer server. The app's
Android backup opt-out is documented in the privacy policy; confirm it against the merged
release manifest of the final AAB before submitting.

## Data collection and security

Reviewed 2026-12-20 against Google's Android data-use guidance, which lists use of the
Google Play Billing Library as an indicator under **Financial info**, and the app's actual
behavior on `main` (BillingManager receives the `yard_owner_pass` purchase/ownership record;
no analytics, ads, accounts, or developer server). Enter exactly this in the Console form;
Walter submits it — this worksheet is not itself a declaration. Re-check only if the final
AAB adds an SDK or the merged manifest gains a permission beyond INTERNET /
ACCESS_NETWORK_STATE (asserted in `ExampleRobolectricTest`).

| Question | Answer |
| --- | --- |
| Does your app collect or share any of the required user data types? | **Yes** — one type only: Financial info → Purchase history (below). |
| Is all of the user data collected by your app encrypted in transit? | **Yes** — purchase traffic goes through Google Play over encrypted connections; the app sends nothing else off-device. |
| Do you provide a way for users to request that their data is deleted? | **No** — the only collected data is the Google Play purchase record, held by Google under the user's Google account; the developer holds no copy to delete. Local saves/settings/cached pass flag are erased in-app (New Yard), via clear storage, or by uninstall, as the privacy policy states. |

### The one declared data type

| Field | Answer |
| --- | --- |
| Category → type | **Financial info → Purchase history** |
| Collected? | **Yes** — the Billing Library returns the `yard_owner_pass` purchase/ownership record (product id, purchase token, owned state) to the app so it can unlock and restore the pass. |
| Shared? | **No** — nothing is sent to a developer server (there is none) or any third party; Google processes the payment as the Play billing provider. |
| Processed ephemerally? | **No** — ownership must persist across sessions via Google Play; the purchase token itself is used in memory only to acknowledge the purchase and is not stored by the app. |
| Required or optional? | **Optional** — only users who buy or restore the one-time pass generate a purchase record; the full free game works without it. |
| Purpose | **App functionality** only (delivering/restoring the purchased unlock). Not analytics, advertising, or personalization. |

Do **not** declare User payment info (card/bank account), credit score, or other financial
info: the app never accesses payment credentials. This is separate from the Play Console
**Financial features** declaration: the app offers no banking, lending, investment,
insurance, or other financial service; its fictional in-game economy and one-time digital
unlock do not make it a financial-services app (answer in the table below).

Official guidance:
- https://developer.android.com/privacy-and-security/declare-data-use#financial-info
- https://support.google.com/googleplay/android-developer/answer/10787469

### Why local saves do not count as collection
Data that is processed only on the device is not "collected" under the Data safety definitions. The game
sends saves nowhere. Two platform exceptions, both disclosed in the privacy policy and neither is
developer collection: (1) Google Play Billing traffic for the optional pass, handled by Google; (2) Android cloud backup and device-to-device transfer are disabled for this app's private data by `allowBackup=false` and explicit exclusions in both `data_extraction_rules.xml` and `backup_rules.xml`; saves, settings and the cached pass flag are not included in those transfers. The purchase token is received in memory only, to acknowledge the purchase; it is not stored
or sent to any developer server (there is none).

## Related declarations elsewhere in App content

| Form | Answer |
| --- | --- |
| Privacy policy | https://mindoblivion.github.io/scrapyard-privacy/ (do not move; Spanish https://mindoblivion.github.io/scrapyard-privacy/es/ — both last deployed successfully Dec 18 2026, developer Phatass, contact phatass731@gmail.com; open both live URLs in a browser before Console submission to confirm availability and matching content; repo copies `play/PRIVACY_POLICY.md` + `play/PRIVACY_POLICY_ES.md` mirror them and are bundled in-app, shown per selected language) |
| Account deletion | Not applicable — no accounts/login; local data deleted via New Yard/erase, clear storage, or uninstall (privacy policy states this EN/ES) |
| Ads | **No, my app does not contain ads** |
| App access | **All functionality is available without special access** (no login) |
| Content rating | See CONTENT_RATING.md |
| Target audience | 13+ recommended (see note in CONTENT_RATING.md); not designed for children |
| News app | No |
| COVID-19 contact tracing / status | No |
| Data safety | As above |
| Government app | No |
| Financial features | **My app doesn't provide any financial features** (the in-game economy is fictional) |
| Health | No |
| Advertising ID | **No** — the app does not use the advertising ID (no ads/analytics SDKs; `AD_ID` permission is not in the manifest) |
