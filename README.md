# ScrapYard Simulator

A first-person scrap-yard sim for Android (and the browser): buy loads at the
gate, test them with a magnet, sort, strip wire, bale, crush cars, melt ingots
in the foundry and sell at the scale. Built with TypeScript, React, three.js /
React Three Fiber and Vite, shipped inside a thin Kotlin WebView shell.

**Closed-test field kit:** [`play/CLOSED_TEST_FIELD_KIT.md`](play/CLOSED_TEST_FIELD_KIT.md) — 12 tester slots plus reserves, opt-in continuity, 14-day schedule and bug-report workflow.

**Current release focus:** see [`play/TEST_READINESS_BOARD.md`](play/TEST_READINESS_BOARD.md) for the detailed closed-test readiness board, current evidence, blockers and Walter gates. The historical portfolio board is [`MASTER-RELEASE-BOARD.md`](MASTER-RELEASE-BOARD.md).

- `web/` – the game (all gameplay, UI, 3D scene, saves, tests).
- `app/` – the Android shell: `WebViewAssetLoader`, Google Play Billing (Yard
  Owner Pass) for the Play flavor, plus a free Amazon flavor without IAP,
  back-button / pause bridge, splash screen, renderer-crash recovery.
- `play/` – Play Store listing, privacy policy, data-safety and content-rating
  answers, release checklist and store art (`play/assets/`).
- `scripts/verify-r8-mapping.sh` – checks the release build kept the JS bridge
  and, for Play, Billing classes through R8.

No ads or analytics. The game itself makes no network calls and its gameplay
works offline; Google Play Billing is the only online service and contributes
the `BILLING`, `INTERNET`, and `ACCESS_NETWORK_STATE` permissions through its
library manifest. The free Amazon flavor has no billing SDK or network
permissions. Haptics use `VIBRATE`. Gameplay saves use local WebView
storage (IndexedDB with a localStorage fallback); Android cloud backup and device-to-device transfer are disabled for the app's private data (`allowBackup=false`; explicit exclusions also cover legacy and modern backup rules). Players should export a save file to a location they control if they want a separate backup.

## Requirements

- Node 20+ and npm (web game)
- JDK 17 and Android SDK platform 37.1 for the app (`compileSdk 37.1`, `targetSdk 36`); Gradle comes from the wrapper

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
./gradlew :app:bundleRelease -PVERSION_CODE=<n> -PVERSION_NAME=2.0   # signed release AAB (needs upload key)
```

Defaults for `versionCode` / `versionName` live in `gradle.properties`
(`DEFAULT_VERSION_CODE`, `DEFAULT_VERSION_NAME`). The application id is
`com.mindoblivion.scrapyard`.

## Release (CI)

`.github/workflows/android-release.yml` builds the web game, bundles it into
the app, and produces:

- a debug APK (always), and
- a signed release AAB only when all four upload-key secrets are configured;
  its R8 mapping is uploaded and checked by `scripts/verify-r8-mapping.sh`.

Without the upload-key secrets, CI builds the debug APK and temporarily builds a
throwaway-key AAB to verify release shrinking, signature integrity and 16 KB
alignment. That temporary AAB is deleted and is **not** uploaded as an artifact
or suitable for Google Play. Upload signing is intentionally deferred until the
first Play submission.

Run it from the Actions tab (**Run workflow**, optional `version_code` and
`version_name`), by pushing a `v*` tag (`versionName` = the tag without `v`),
or by pushing to `play-release`. Upload-key secrets (configure only when preparing the Play upload):
`KEYSTORE_BASE64`, `STORE_PASSWORD`, `KEY_PASSWORD`, and `UPLOAD_CERT_SHA256` (the owner-confirmed SHA-256 fingerprint for alias `upload`).

Before a Play upload, walk through `play/RELEASE_CHECKLIST.md`.

## Boot intro

Cold launches play the PHAT STUDIOS intro (`web/public/intro/`, logic in
`web/src/boot/studioIntro.ts`, view in `web/src/ui/StudioIntro.tsx`) over the
title. Add `?nointro=1` to the URL (smoke tests, playthrough scripts) to skip
it; dev builds also honour `localStorage['scrapyard.nointro'] = '1'`.

## Settings and accessibility

Pause menu: Resume, Settings, Controls & Help, Jobs & Achievements, Customize
Worker, Save Game, Save & Main Menu, New Yard (confirmed). The Yard Owner Pass
and its perks are available only in the Google Play flavor; the Amazon build
has no purchase or restore UI.
Settings has eight tabs (Audio, Graphics, Controls, Gameplay, Accessibility,
Language, Data, About), each with its own reset. Accessibility covers text
size, colour-blind cues (shape/symbol plates on sorting bins, OK/HIGH/TRIP tags
on pressure readouts, striped fault bars), reduced motion and a high-contrast
HUD. Interactive controls are at least 44 px. Languages: English and Spanish.

### Localization
Menus, settings and HUD chrome use keyed strings in `web/src/i18n/strings.ts`.
Everything else (machine sheets, shift guide, help, jobs & achievements, reward
cards, toasts) goes through `tx('English text', [args])`, keyed by the English
source; Spanish lives in `web/src/i18n/contentEs.ts`, generated by
`python3 web/tools/es_src/build.py` from `web/tools/es_src/*.json`. Strings the
sim builds (toasts, job labels) are matched against `{0}` patterns at render
time (`txAuto`). `web/tools/i18n-extract.cjs` lists or wraps a file's visible
strings; `i18nCoverage.test.ts` fails on any untranslated key or tx() string.

## Licenses

See `web/ASSETS_LICENSES.md` for every bundled asset and tool.

See `CHANGELOG.md` for the current feature set and release history.
