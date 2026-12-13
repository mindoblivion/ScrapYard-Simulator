# Play Console — Data safety answers

Section: **App content → Data safety**. These answers match the build on `main` (no analytics, no ads,
no networking code of its own; only Google Play Billing). The merged manifest does contain INTERNET and
ACCESS_NETWORK_STATE, merged from the Play Billing 9.2.1 dependency. The game itself never uses these
permissions for its own networking. Confirm the merged manifest again for every release because the
transitive manifest can change when Billing is upgraded. Do not infer from these permissions alone
whether data is collected; review the Billing purchase-token and ownership behavior separately.

## Data collection and security

| Question | Answer |
| --- | --- |
| Does your app collect or share any of the required user data types? | **Recommended answer: YES** — declare Financial info → Purchase history for the Billing Library purchase/ownership flow. Google lists use of Play Billing as an indicator under Financial info; this app queries owned purchases and processes a purchase token for acknowledgement. Owner must confirm the final form against the exact release binary. |
| Is all of the user data collected by your app encrypted in transit? | **Recommended answer: YES**, limited to the identified Billing flow, which communicates with Google Play over its secured billing connection. Re-check the final SDK and merged manifest before submission. |
| Do you provide a way for users to request that their data is deleted? | **Recommended answer: NO** — the app has no developer-operated account or server-side purchase database and provides no request-deletion workflow. Users manage Google Play purchase records through Google; local app data can be erased via New Yard, clear storage or uninstall. |

**Do not submit the old blanket "No collection" answer.** The evidence supports declaring **Financial info → Purchase history** for **App functionality**: the app queries owned purchases and receives the product ID, purchase state and purchase token for the optional pass. Google lists use of Play Billing as an indicator under Financial info, and defines Purchase history as information about purchases or transactions. Do not declare credit-card/bank-account data: the app never accesses payment credentials. The owner must confirm the collected/shared toggles in the final Play Console form, including whether the purchase acknowledgement transfer qualifies for the user-initiated-action sharing exception.

### Billing-specific review required before submitting Data Safety
The app uses Google Play Billing and receives a purchase record/ownership result for `yard_owner_pass`.
Google's current Android data-use guidance lists use of the Google Play Billing Library as an indicator
under **Financial info**. The form defines **Purchase history** as information about purchases or
transactions. This app queries owned purchases and processes the product ID, purchase state and token,
so the conservative and evidence-based recommendation is to declare Purchase history for **App
functionality**. The app never accesses card/bank details and has no developer server. In the form,
declare collection; review the sharing question against the user-initiated-action exception because the
token acknowledgement is part of the user's purchase/restore flow. The owner must confirm the final
answers in Play Console for the actual release binary.

Official guidance:
- https://developer.android.com/privacy-and-security/declare-data-use#financial-info
- https://support.google.com/googleplay/android-developer/answer/10787469

**Privacy-policy consistency check:** the current EN/ES policy copies already disclose that Google Play returns a purchase token and ownership status, and that the token is processed in memory only. However, the short-form statements “We do not collect any personal data” and “the game itself does not connect to the internet” should be reconciled with the final Purchase history classification and the Billing Library's network traffic. If the final Data Safety answer declares Purchase history, revise those absolute statements to distinguish developer-operated storage/servers and payment credentials from Google Play purchase/ownership processing; update both languages and both hosted pages together.

This review is separate from the Play Console **Financial features** declaration: the app offers no banking, lending, investment, insurance, or other financial service; its fictional in-game economy and one-time digital unlock do not make it a financial-services app.

If Play Console requires Purchase history to be declared, use **Financial info → Purchase history**
with purpose **App functionality**; confirm whether it is collected/shared according to the actual
Billing Library behavior. Do not claim user payment information (card/bank account), which the app never
accesses. The app receives only the purchase token and owned state needed to unlock the pass, keeps no
payment credentials and sends no purchase record to a developer server.

### Local saves, Android Auto Backup and Play Billing are separate data flows

**Local saves:** the game processes save data on-device and does not send it to a developer server. Google Play defines on-device-only processing as outside collection. That conclusion applies to ordinary gameplay/local saves, not automatically to Android's platform backup.

**Android Auto Backup:** the manifest allows Android backup and the default backup rules may include app-private DataStore data. Android's backup service can transfer eligible app data to the user's Google account/device-transfer destination under system and account settings. The developer does not receive those copies, but this is still a platform-managed off-device transfer. Keep the privacy-policy disclosure and verify whether the exact backup configuration needs a Data Safety declaration; do not assume it is an exemption without confirming the current Play guidance.

**Google Play Billing:** this is not a local-only flow. `BillingManager.kt` queries owned purchases, receives the product ID, purchase state and purchase token, and sends the token to Google Play through `acknowledgePurchase`. The app does not persist the token and has no developer backend, but Google Play's Data Safety definition explicitly includes data transmitted off-device by SDKs, and its payment-service FAQ says to consider purchase history separately from card/bank credentials. Therefore, do not categorically describe all Billing traffic as an excluded platform exception. Keep **Financial info → Purchase history** pending until the owner verifies the final SDK behavior and Play Console's form. Do not declare user payment info: the app never accesses card/bank credentials.

## Related declarations elsewhere in App content

| Form | Answer |
| --- | --- |
| Privacy policy | https://mindoblivion.github.io/scrapyard-privacy/ (do not move; Spanish https://mindoblivion.github.io/scrapyard-privacy/es/ — both live Dec 12 2026, developer Phatass, contact phatass731@gmail.com; repo copies `play/PRIVACY_POLICY.md` + `play/PRIVACY_POLICY_ES.md` mirror them and are bundled in-app, shown per selected language) |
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
