# ScrapYard Simulator

A first-person scrap-yard sim for Android (and the browser): buy loads at the
gate, test them with a magnet, sort, strip wire, bale, crush cars, melt ingots
in the foundry and sell at the scale. Built with TypeScript, React, three.js /
React Three Fiber and Vite, shipped inside a thin Kotlin WebView shell.

- `web/` – the game (all gameplay, UI, 3D scene, saves, tests).
- `app/` – the Android shell: `WebViewAssetLoader`, Play Billing (Yard Owner
  Pass), back-button / pause bridge, splash screen, renderer-crash recovery.
- `play/` – Play Store listing, privacy policy, data-safety and content-rating
  answers, release checklist and store art (`play/assets/`).
- `scripts/verify-r8-mapping.sh` – checks the release build kept the JS bridge
  and Play Billing classes through R8.

No ads, no analytics, no network calls from the game, no extra permissions.
Saves stay on the device (IndexedDB with a localStorage backup).

## Requirements

- Node 20+ and npm (web game)
- JDK 17 and the Android SDK (API 35) for the app; Gradle comes from the wrapper

## Build and run (web)

```bash
cd web
npm ci
npm run dev                # local dev server
npm run build              # type-check + production bundle in web/dist
npx vite build --outDir <dir> --base ./   # relocatable build for local testing
```

## Test

```bash
cd web
npx tsc -b                 # type-check
npx vitest run             # unit tests (sim, saves, settings, i18n, economy pacing, juice)
```

`src/sim/__tests__/economy.test.ts` simulates an average player for 10 shifts
(seeded) and writes the pacing curve to `web/tools/economy_curve.json`; it fails
on a dead shift (no new goal) or a grind wall (next level more than ~2 shifts
away).

## Build the Android app

```bash
cd web && npm run build:android    # bundles the game into app/src/main/assets/web
cd .. && ./gradlew :app:assembleDebug        # debug APK
./gradlew :app:bundleRelease -PVERSION_CODE=<n> -PVERSION_NAME=1.0.0   # release AAB (needs signing config)
```

Defaults for `versionCode` / `versionName` live in `gradle.properties`
(`DEFAULT_VERSION_CODE`, `DEFAULT_VERSION_NAME`). The application id is
`com.mindoblivion.scrapyard`.

## Release (CI)

`.github/workflows/android-release.yml` builds the web game, bundles it into
the app, and produces:

- a debug APK (always), and
- a signed release AAB, R8-minified, with its mapping uploaded and checked by
  `scripts/verify-r8-mapping.sh`. With no upload key configured it signs with
  a throwaway key so the release path is still verified.

Run it from the Actions tab (**Run workflow**, optional `version_code` and
`version_name`), by pushing a `v*` tag (`versionName` = the tag without `v`),
or by pushing to `play-release`. Upload-key secrets: `KEYSTORE_BASE64`,
`STORE_PASSWORD`, `KEY_PASSWORD` (alias `upload`).

Before a Play upload, walk through `play/RELEASE_CHECKLIST.md`.

## Settings and accessibility

Pause menu: Resume, Settings, Controls & Help, Jobs & Achievements, Customize
Worker, Yard Owner Pass, Save Game, Save & Main Menu, New Yard (confirmed).
Settings has eight tabs (Audio, Graphics, Controls, Gameplay, Accessibility,
Language, Data, About), each with its own reset. Accessibility covers text
size, colour-blind cues (shape/symbol plates on sorting bins, OK/HIGH/TRIP tags
on pressure readouts, striped fault bars), reduced motion and a high-contrast
HUD. Interactive controls are at least 44 px. Languages: English and Spanish.

## Licenses

See `web/ASSETS_LICENSES.md` for every bundled asset and tool.
