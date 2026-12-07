# Play Console — Data safety answers

Section: **App content → Data safety**. These answers match the build on `main` (no analytics, no ads,
no networking code of its own; only Google Play Billing). The merged manifest does contain INTERNET and
ACCESS_NETWORK_STATE, added transitively by Play Billing 8.3.0 via
`com.google.android.datatransport:transport-backend-cct`; the game itself never uses them, and data that
Google Play's own billing services handle is not declared by the developer. Re-check these answers if a
library is added later.

## Data collection and security

| Question | Answer |
| --- | --- |
| Does your app collect or share any of the required user data types? | **No** |
| Is all of the user data collected by your app encrypted in transit? | Not applicable (no data collected). If the form still asks, answer **Yes** — the only traffic is Google Play Billing, which is encrypted. |
| Do you provide a way for users to request that their data is deleted? | Not applicable (no data collected). Saves are local; uninstalling or "New Yard" deletes them. |

Because the answer to the first question is **No**, the remaining data-type pages are skipped and the
store listing shows **"No data collected"** and **"No data shared with third parties"**.

### Why purchases do not count as collection
Google Play processes the Yard Owner Pass payment. Under Play's rules, data handled by Google Play's
billing system on Google's behalf is not "collected" by the app. The app only receives an opaque purchase
token and the "owned" status, keeps nothing about the user, and sends nothing to any server.

### Why local saves do not count as collection
Data that is processed only on the device and never sent off it is not "collected" under the Data safety
definitions.

## Related declarations elsewhere in App content

| Form | Answer |
| --- | --- |
| Privacy policy | URL of the hosted `PRIVACY_POLICY.md` (see RELEASE_CHECKLIST.md) |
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
