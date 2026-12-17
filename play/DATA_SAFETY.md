# Play Console — Data safety answers

Section: **App content → Data safety**. This is a preparation worksheet, not a submitted declaration. The
build on `main` has no analytics, ads, account system or developer-operated backend; it uses Google Play
Billing for the one-time `yard_owner_pass`. The merged manifest contains INTERNET and
ACCESS_NETWORK_STATE, added transitively by Play Billing 9.2.1 (asserted in
`ExampleRobolectricTest`). Do not infer the final Data safety answers from the absence of a developer
server: the Billing Library's purchase-history handling must be reviewed against the current Play form. The app's Android backup opt-out is documented in the privacy policy and must be confirmed against the merged release manifest.

## Data collection and security

| Question | Answer |
| --- | --- |
| Does your app collect or share any of the required user data types? | **PENDING — do not submit an answer until the Billing Library Purchase history and backup reviews below are resolved.** |
| Is all of the user data collected by your app encrypted in transit? | **PENDING** — answer only after the final collected-data classification is confirmed; Google Play Billing traffic is encrypted. |
| Do you provide a way for users to request that their data is deleted? | **PENDING** — local saves can be erased via New Yard, clear storage or uninstall; confirm the final declaration against any data type Play requires to be declared. |

**Do not submit the proposed "No" answer until the billing-specific financial-info review below is completed.** If the final Play Console form treats the app's use of Play Billing and its access to the pass purchase/ownership record as collection of Purchase history, declare that data type for app functionality. Do not declare credit-card/bank-account data: the app never accesses payment credentials.

### Billing-specific review required before submitting Data Safety
The app uses Google Play Billing and receives a purchase record/ownership result for `yard_owner_pass`.
Google's current Android data-use guidance lists use of the Google Play Billing Library as an indicator
under **Financial info**, including the **Purchase history** data type. Google Play's Data Safety help
also says developers should consider whether their app collects purchase history or receives financial
information from a payment service. The app never accesses card/bank details and sends no purchase
record to a developer server, but the Console declaration must be checked against the exact final SDK
behavior and Play's current form. Do not treat the "No" answer above as final until this review is done.

Official guidance:
- https://developer.android.com/privacy-and-security/declare-data-use#financial-info
- https://support.google.com/googleplay/android-developer/answer/10787469

This review is separate from the Play Console **Financial features** declaration: the app offers no banking, lending, investment, insurance, or other financial service; its fictional in-game economy and one-time digital unlock do not make it a financial-services app.

If Play Console requires Purchase history to be declared, use **Financial info → Purchase history**
with purpose **App functionality**; confirm whether it is collected/shared according to the actual
Billing Library behavior. Do not claim user payment information (card/bank account), which the app never
accesses. The app receives only the purchase token and owned state needed to unlock the pass, keeps no
payment credentials and sends no purchase record to a developer server.

### Why local saves do not count as collection
Data that is processed only on the device is not "collected" under the Data safety definitions. The game
sends saves nowhere. Two platform exceptions, both disclosed in the privacy policy and neither is
developer collection: (1) Google Play Billing traffic for the optional pass, handled by Google; (2) Android cloud backup and device-to-device transfer are disabled for this app's private data by `allowBackup=false` and explicit exclusions in both `data_extraction_rules.xml` and `backup_rules.xml`; saves, settings and the cached pass flag are not included in those transfers. The purchase token is received in memory only, to acknowledge the purchase; it is not stored
or sent to any developer server (there is none).

## Related declarations elsewhere in App content

| Form | Answer |
| --- | --- |
| Privacy policy | https://mindoblivion.github.io/scrapyard-privacy/ (do not move; Spanish https://mindoblivion.github.io/scrapyard-privacy/es/ — both live Dec 11 2026, developer Phatass, contact phatass731@gmail.com; repo copies `play/PRIVACY_POLICY.md` + `play/PRIVACY_POLICY_ES.md` mirror them and are bundled in-app, shown per selected language) |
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
