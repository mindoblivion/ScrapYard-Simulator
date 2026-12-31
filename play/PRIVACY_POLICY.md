# Privacy Policy — Scrap Yard Simulator

_Last updated: December 31, 2026. Developer: Phatass. Contact: phatass731@gmail.com._
_Live version: https://mindoblivion.github.io/scrapyard-privacy/ (Spanish: https://mindoblivion.github.io/scrapyard-privacy/es/)_

Scrap Yard Simulator ("the game") is made by independent developer Phatass ("we", "us"). This policy
explains what happens to your information when you play the game on Android.

## The short version

- **We do not operate accounts, advertising, analytics, crash reporting or tracking.** The game has no developer-operated account system or backend and does not upload gameplay saves or worker profiles to us. Google Play Billing or Amazon Appstore IAP is a separate platform service used for the optional purchase, depending on the store build; its purchase and ownership data flow is described below.
- **Your saves stay on your device.** Game progress, settings and your worker's look are stored
  locally in the app's private storage. We never receive them.
- **Purchases are handled by the store for your app edition.** Google Play handles purchases in the Google Play edition; Amazon Appstore handles purchases in the Fire tablet edition. If you buy the optional one-time Yard Owner Pass
  (product ID `yard_owner_pass`), the payment is processed by the store for your edition under
  [Google's Privacy Policy](https://policies.google.com/privacy). The game does not receive or store your name, email address or payment details. It receives only the store-provided product and entitlement information needed to determine whether the pass is owned, including after a reinstall or on another device signed in to the same store account.

When you buy or restore the pass in the Google Play edition, the Google Play Billing Library communicates with Google Play and the app receives the product ID, purchase state and purchase token needed to determine whether the pass is owned. The app processes the token in memory and sends it back to Google Play in an acknowledgement request. The token is not persisted by the app or sent to a developer-operated server. Google Play processes payment credentials under its own terms and privacy policy.\n\nIn the Amazon Fire tablet edition, the Amazon Appstore SDK communicates with Amazon Appstore. The app receives an app-specific Amazon user ID, marketplace, product SKU, localized price and receipt/ownership status so it can display the pass price, grant or restore the entitlement, and detect canceled purchases. The app stores only the Amazon user ID and a local pass-ownership flag in private device storage; receipt IDs are processed in memory for Amazon fulfillment and are not sent to a developer-operated server. Amazon processes account and payment information under its own terms and [privacy notice](https://www.amazon.com/gp/help/customer/display.html?nodeId=468496).

## Information the game stores on your device

| Data | Why | Where it lives |
| --- | --- | --- |
| Game saves (yard, cash, progress, achievements) | So you can continue playing | On your device only |
| Settings (language, volume, graphics, controls) | To remember your preferences | On your device only |
| Your worker's appearance | So your character looks the way you chose | On your device only |
| A cached "Yard Owner Pass owned" flag | So the pass works offline | On your device only |
| Amazon app-specific user ID (Amazon edition only) | To scope the local entitlement to the signed-in Amazon account | On your device only |

You can export a save file yourself from the pause menu, and import a save file you choose.
Exported files go wherever you choose to put them; we never see them. Android cloud backup and device-to-device transfer are disabled for the app's private data. Your saves therefore are not
included in Android backup or automatic device transfer. Keep an exported save file in a location
you control if you want a separate backup.

## Network access

Gameplay and save management are designed to work offline, and the app does not upload gameplay saves to a developer server. The Google Play Billing Library uses network access to retrieve product details, query purchase ownership and acknowledge purchases in the Google Play edition. The Amazon Appstore SDK uses network access to retrieve product details and purchase history in the Fire tablet edition. The corresponding merged Android manifests include the network permissions required by each store SDK. Billing communications are handled by Google Play under [Google's Privacy Policy](https://policies.google.com/privacy) or Amazon Appstore under [Amazon's privacy notice](https://www.amazon.com/gp/help/customer/display.html?nodeId=468496).

## Permissions

- **Vibrate** — for optional haptic feedback (can be turned off in Settings).
- **Store billing and network access** — Google Play Billing is included in the Google Play build; Amazon Appstore IAP and package-visibility declarations are included in the Fire tablet build. These support the optional purchase and are not used for gameplay telemetry.

## Children

The game is not directed at children under 13. The developer does not operate accounts or collect gameplay saves through a developer backend. If a user makes or restores the optional purchase, Google Play or Amazon Appstore processes the associated purchase and ownership information through its billing service, subject to that provider's terms and privacy policy.

## Deleting your data

There is no developer-operated account or game backend containing player saves. Uninstalling the game, or clearing its storage in Android Settings, deletes app data from your device. Android cloud backup and device-to-device transfer are
disabled for the app's private data. Google Play manages purchase records associated with your Google account under its own policies. Starting a "New Yard" in the game erases that save slot.

## Purchases, refunds and support

The Yard Owner Pass is a single optional one-time purchase, not a subscription. The price shown in
Google Play at the time of purchase is the price you pay; Google Play may show it in your local
currency. Refunds are handled under Google Play's refund policies. If the pass does not unlock
after a purchase, first check that the same Google Play or Amazon account that bought it is signed in, then
contact us at phatass731@gmail.com — please do not send payment-card details by email.

## Changes

If this policy changes, the new version will be posted at this same address with a new "last
updated" date, before any version of the game that changes these data practices is released.

## Contact

Questions about this policy: **phatass731@gmail.com**
