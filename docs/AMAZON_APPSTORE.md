# Amazon Appstore / Fire tablet release

The Amazon Fire edition is a free build with no in-app purchases. The Google Play
edition retains its existing Yard Owner Pass and Play Billing implementation.
Amazon-only builds omit the billing SDK, purchase receiver, billing/network
permissions, package-visibility declarations, purchase UI, and material-handler
crane. The auto-sort conveyor remains available for hired crew.

Both variants use the same application ID (`com.mindoblivion.scrapyard`), game
assets, save format, and shared game code. Do not install the two variants over
one another during QA unless the signing certificate and application ID match.

## Fire tablet compatibility profile

| Setting | Current value | Notes |
|---|---:|---|
| Application ID | `com.mindoblivion.scrapyard` | Must remain stable for the Amazon listing |
| minSdk | 24 | Supports Fire OS 6 / API 25 and newer; Fire OS 5 devices are excluded |
| targetSdk | 36 | Meets Amazon's published Fire OS 16 minimum |
| Compile SDK | 37.1 | Build-time SDK; does not raise the target SDK |
| Orientation | Sensor landscape | The game is designed for landscape play |
| Hardware acceleration | Enabled | Required for the WebView / WebGL game |
| Camera / GPS / telephony | Not required | Do not add unnecessary hardware feature requirements |

Amazon accepts APK and AAB binaries for the Fire OS release track. The Appstore can convert an AAB into optimized APKs. Review the supported-device list after uploading because manifest features, minimum API, screen support, and device filters affect availability.

## Amazon Developer Console setup

Before the first store test:

1. Create the Scrap Yard Simulator app listing in the Amazon Developer Console for **Fire OS**.
2. Use package name `com.mindoblivion.scrapyard`.
3. Configure the listing as a free app with no IAP products.
4. Link the current English and Spanish privacy policies.

No Amazon billing product, SDK key, receipt-verification service, or purchase
sandbox configuration is needed.

## Build commands

From the repository root:

```bash
# Google Play variant
./gradlew :app:assemblePlayDebug :app:testPlayDebugUnitTest
./gradlew :app:bundlePlayRelease :app:assemblePlayRelease

# Amazon Fire variant
./gradlew :app:assembleAmazonDebug :app:testAmazonDebugUnitTest
./gradlew :app:bundleAmazonRelease :app:assembleAmazonRelease
```

The Amazon variant has no store SDK dependency or billing manifest overlay.
Its merged manifest should not include `INTERNET`, `ACCESS_NETWORK_STATE`, Amazon
package visibility, or an IAP response receiver. Its game assets are bundled and
playable offline.

## Free-build verification

Run `:app:assembleAmazonDebug` and `:app:testAmazonDebugUnitTest`. Confirm the
Amazon build has no Pass purchase/restore controls or locked Pass perks, has no
material-handler crane, controls, or collision, and retains the conveyor used by
hired crew. Verify Google Play Pass purchase, restore, crane, and entitlement
behavior remain unchanged with the Play flavor.

## Release verification checklist

- [ ] Amazon Developer Console listing exists and package name matches.
- [ ] Amazon listing is free and has no IAP products.
- [ ] Physical Fire tablet QA passes at supported screen sizes and densities.
- [ ] WebView/WebGL performance, audio, haptics, safe areas, save import/export, pause/resume, and low-memory recovery are tested on device.
- [ ] English and Spanish public privacy pages are updated and reachable.
- [ ] Release AAB/APK is signed with the permanent owner-controlled release key, not the CI throwaway key.
- [ ] Store listing icon, screenshots, feature graphic, age rating, content declarations, and support contact are entered in the Amazon Console.
- [ ] Amazon pre-submission checklist and physical-device test are complete.

## Build verification

Pull-request workflows build both store variants, run web and Android tests,
check Amazon merged-manifest permissions and SDK contents, and verify R8 keeps
the WebView bridge and Play Billing classes. Amazon release builds need only the
normal signing setup; there is no receipt endpoint or Amazon purchase service.

No Worker deployment, production secret, receipt endpoint, or purchase/refund
testing is part of the Amazon release process.

## Official references

- [Fire OS device filtering and compatibility](https://developer.amazon.com/docs/app-submission/device-filtering-and-compatibility)
- [Amazon Appstore submission](https://developer.amazon.com/docs/app-submission/publish-app-login-and-add-app)
- [Amazon's official Kotlin IAP sample](https://github.com/AmazonAppDev/amazon-iap-kotlin)

## Pull-request release gate

GitHub Actions runs the Android minified release rehearsal and Amazon Fire
release build for pull requests targeting `main`. These jobs verify optimized
R8 mappings, the WebView bridge, and the Amazon flavor's lack of billing
permissions and SDKs. When production signing secrets are not configured, the
workflows use disposable CI keys; those artifacts are for verification only
and must never be uploaded to a store. A compile-only CI run is not a substitute
for the minified release checks.

## Controller support (both storefronts)

Bluetooth/USB gamepads work in the Play and Amazon builds through the
web layer's Gamepad API (`web/src/input/gamepad.ts`): left stick/D-pad
walk and steer, right stick looks, A uses/confirms, B goes back, X
inspects, Y switches camera, LB runs, RB toggles the magnet, Start
pauses; in the forklift LB/RB work the forks, LT brakes, RT/Select tilt
the mast, X is the engine, Y the parking brake, L3 the horn and B exits
the cab. Menus: D-pad moves focus, A presses, B/Start goes back. The
mapping is printed in Help → Controls → Controller (EN/ES). The manifest
declares `android.hardware.gamepad` and `android.hardware.touchscreen`
as not required, so controller-first devices can install the game;
touch and keyboard are unchanged. No Amazon IAP is involved: the Amazon
build remains free with no purchase UI. Physical pad + Fire tablet
verification is still a device gate.
