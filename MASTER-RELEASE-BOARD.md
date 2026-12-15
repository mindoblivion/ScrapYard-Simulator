# Master Game Release Board

**Maintainer:** mindoblivion  
**Last reviewed:** December 15, 2026  
**Purpose:** Single source of truth for engineering readiness, physical-device acceptance, and Google Play Console readiness across the active Android game repositories.

## How to read this board

- **Engineering / CI** means source code, automated tests, Android packaging, release workflow, and repository documentation.
- **Physical device** means a real install on representative Android hardware, including lifecycle, performance, touch, save, and visual checks. CI does not satisfy this gate.
- **Play Console** means declarations, store listing/assets, products, test tracks, account eligibility, and production access. Repository files do not prove that Console tasks are complete.
- A project is **upload-ready** only when all three tracks are green and the production AAB is signed with the correct upload key.
- Status is evidence-based. Unknown means not verified, not assumed complete.

## Repository inventory scope

The linked GitHub account currently exposes seven game repositories in this release board: Scrap Yard Simulator, ScrapRush, USA Commander, Eldmere RPG, Sand & Steel, Bloomline, and Hero's Trials. The archived `123` repository is an AI Studio starter template, `Glb-files-for-military-vehicles` is an asset repository, and the privacy-policy repositories are support infrastructure, not standalone games. I did not find a repository named `Scrapyard Singularity` or `Scrap-N-Steel` in the accessible repository inventory/search; if that game lives under another owner or account, it is not included in this board yet.

**Open GitHub issue/PR audit (Dec 13, 2026):** no open issues or pull requests in Scrap Yard Simulator, ScrapRush, USA Commander, Eldmere RPG or Bloomline. Hero's Trials has draft PR #1, which preserves recovered Base44 source and is not ready to merge until the standalone migration is reviewed. Sand & Steel has only #575 (low-end performance / Play policy) and #329 (physical-device acceptance); both remain open because they require real-device or Play Console evidence. A new environment-hygiene regression exposed unused .env.example variables and missing local-env ignores; removed the stale VITE_APP_TITLE/GEMINI_API_KEY template entries and added .env/.env.* ignores while keeping .env.example tracked. Environment-gate unit/surface tests and production build/startup asset check both passed in run 49077854954.

## Priority order

| Priority | Game / repository | Current state | Engineering / CI | Physical device | Play Console |
|---:|---|---|---|---|---|
| 1 | [Scrap Yard Simulator](https://github.com/mindoblivion/ScrapYard-Simulator) | Closest to submission | 🟢 Latest standard CI [49619373755](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49619373755) and Android release rehearsal [49619373814](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49619373814) passed at main source `cd83e0c5`, v2.0 / versionCode 155. The latest rehearsal built the web game, debug APK, minified release rehearsal, passed Android unit tests, R8 bridge/Billing retention, signer verification and 16 KB alignment. Artifact [16917903799](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49619373814/artifacts/16917903799), debug APK 16917744077 and R8 mapping 16917514351 are disposable/CI-key only, NOT FOR PLAY. Release checklist and device acceptance reference vc155. Data Safety answers remain pending Billing Purchase history and Android Auto Backup/sharing classification. | 🟠 Not yet signed off | 🟠 Production signing, owner confirmation of Purchase history and Android Auto Backup/sharing classification, physical-device acceptance, store assets and closed testing remain |
| 2 | [ScrapRush](https://github.com/mindoblivion/ScrapRush) | Release candidate v1.3.9 / vc26 | 🟢 Main-branch save hardening passed full Android CI + rehearsal [49646352284](https://github.com/mindoblivion/ScrapRush/actions/runs/49646352284): all formula/save/corruption/performance, localization/accessibility and mobile-layout harnesses; debug/release APK+AAB, disposable signer verification and 16 KB alignment. Rehearsal artifact [16929642008](https://github.com/mindoblivion/ScrapRush/actions/runs/49646352284/artifacts/16929642008) is ephemeral-key only / NOT FOR PLAY. Play checklist/changelog evidence refresh is being revalidated in runs 49646976912/49646983874. A separate feature branch passed CI but is 7 commits ahead and 172 behind main with diverged ancestry; it has no PR and is not safe to merge wholesale. | 🟠 Acceptance checklist not completed | 🟠 Production-key AAB, feature graphic export, genuine screenshots, device acceptance, owner verification of policy identity and Console gates remain |
| 3 | [USA Commander](https://github.com/mindoblivion/USA-Commander) | Implemented game; release prep | 🟢 Latest Android verification [49173361946](https://github.com/mindoblivion/USA-Commander/actions/runs/49173361946) passed after the Blender checkpoint asset/license updates. The 16-test save/hull/repair regression suite and Android release verification baseline [49077560918](https://github.com/mindoblivion/USA-Commander/actions/runs/49077560918) also passed. Latest artifact [16700817132](https://github.com/mindoblivion/USA-Commander/actions/runs/49173361946/artifacts/16700817132) is CI-only / NOT FOR PLAY. | 🟠 Not yet signed off | 🟠 Production signing, upload the existing asset ZIP, genuine screenshots and Console setup remain |
| 4 | [Eldmere RPG](https://github.com/mindoblivion/eldmere-rpg) | Implemented RPG; validated test suite | 🟢 Loot integrity fixes passed: casket opening now requires a real casket in inventory; casket and Theatre of Thorns guaranteed rewards bank overflow when inventory is full. Full CI [49077778712](https://github.com/mindoblivion/eldmere-rpg/actions/runs/49077778712) passed `test:all` + Playwright smoke; Android rehearsal [49077778701](https://github.com/mindoblivion/eldmere-rpg/actions/runs/49077778701) passed debug APK, disposable-key release APK, R8 bridge guard and cleanup at v1.1.0 / vc156. Artifact 16660881522 is NOT FOR PLAY. | 🟠 Not yet signed off | 🟠 Production signing, genuine device screenshots, physical-device acceptance and Play Console setup remain |
| 5 | [Sand & Steel](https://github.com/mindoblivion/Sand-and-Steel) | Playable Colosseum vertical slice | 🟢 Current environment gate [49077854954](https://github.com/mindoblivion/Sand-and-Steel/actions/runs/49077854954) passed unit/surface tests and production build/startup asset check after removing unused `.env.example` variables and ignoring local `.env` files. Current launch scope remains the owner-approved Colosseum-only Android vertical slice; issue #575 tracks low-end performance and #329 tracks device acceptance. Prior Android rehearsal 49075108191 passed. | 🟠 Incomplete: low-end hardware performance, full duel/save/lifecycle and UI acceptance still require real-device evidence | 🟠 Production-signed AAB, verify/export feature graphic, genuine screenshots and Play Console policy declarations remain |
| 6 | [Bloomline](https://github.com/mindoblivion/Bloomline) | 200-level native puzzle game; offline v1 release preparation | 🟢 Latest Android CI [49080117284](https://github.com/mindoblivion/Bloomline/actions/runs/49080117284) passed unit tests, lint, debug APK and release AAB after the store-asset documentation refresh. The earlier full verification [49077299522](https://github.com/mindoblivion/Bloomline/actions/runs/49077299522) includes the `Int.MIN_VALUE` deterministic-seed regression, offline manifest, signer, APK alignment and native 16 KB checks. Artifact [16662255355](https://github.com/mindoblivion/Bloomline/actions/runs/49080117284/artifacts/16662255355) is CI-only / NOT FOR PLAY. Seven procedural OBJ meshes are cleared; biome/valley imagery and launcher artwork remain uncleared. | 🟠 Not yet signed off | 🟠 Production signing, store assets, privacy/licensing and Console setup remain; Data Safety and commercial provenance for remaining image groups need owner confirmation |
| 7 | [Hero's Trials: Horde Survivor](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor) | Source recovered; migration underway | 🟢 Recovery branch CI [49077488545](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49077488545) passed clean dependency install, ESLint, eight save/progression tests and Vite production build after disabling Base44 analytics/editor/HMR/navigation hooks. Source remains Base44 auth/entity-coupled, has no committed lockfile or media directory, and has no Android wrapper or release package. | ⚪ Not yet applicable; no standalone Android build | ⚪ Not yet applicable; no release candidate |

## Active work queue

### Priority 1 — Scrap Yard Simulator

**Repository:** `mindoblivion/ScrapYard-Simulator`  
**Current main:** PR #64 merged; subsequent billing, release-workflow, privacy and release-board hardening commits are on main  
**Latest completed standard CI:** [run 49078126300](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49078126300) passed Android compile + web checks on source commit `53341184`; the follow-up docs-only CI run 49078525087 is running. Latest Android release rehearsal [run 49078126283](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49078126283) passed web tests, debug APK/JVM tests, minified release APK, R8 JS bridge/Billing retention, signer verification and 16 KB alignment at v2.0 / versionCode 155. Rehearsal artifact [16661441466](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49078126283/artifacts/16661441466), debug APK [16661356627](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49078126283/artifacts/16661356627) and R8 mapping [16661271765](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49078126283/artifacts/16661271765) are disposable-key only / NOT FOR PLAY. Production AAB build/upload was skipped because the four owner signing secrets are absent.

Engineering:
- [x] PR #64 deduplicating machine/vehicle components merged.
- [x] Branch/PR audit: no open PRs remain. Compared the Play release branch and representative save, ledger, crusher, foundry, forklift, vehicle, CI and dependency branches against main. Main contains the substantive save-recovery/sanitization, machine/vehicle, economy and CI fixes; branch-only snapshots are substantially behind and superseded. Do not bulk-merge stale branches. The `play-release` branch is 3 commits ahead / 250+ behind and differs only in an AndroidManifest permission comment and release-checklist versionName text. Those useful corrections are now applied on main (Billing permission wording + default versionName 2.0); do not merge the stale branch.
- [x] Previous Node24 CI run 48991508942 passed Android Kotlin compilation/JVM tests and web listing/security/tests/build.
- [x] Web listing/artifact validator passed in run 49010838246.
- [x] Add explicit authoritative flag to native billing state so only a successful complete Play owned-purchases query can revoke a cached pass; purchase-flow callbacks cannot revoke it.
- [x] Add eight dedicated web entitlement reducer regression tests plus native JSON assertions for authoritative/pending/price states.
- [x] Clear stale localized product price when Play Billing disconnects or product lookup fails.
- [x] Require `UPLOAD_CERT_SHA256` and verify the production AAB signer fingerprint before the release workflow uploads its artifact.
- [x] Review current Google Play Data Safety guidance: Billing Library usage is a Financial info/Purchase history indicator; flagged the existing blanket “No collection” draft for owner review instead of treating it as final.
- [x] Correct the stale Billing Library version note from 8.3.0 to 9.2.1 and remove the unverified transitive dependency-path claim.
- [x] Sync the shared English/Spanish privacy policy pages and Markdown reference; add a plain-language disclosure that Google Play returns a purchase token/ownership status, processed in memory and not sent to a developer server. GitHub Pages deployment 49042136902 passed.
- [x] Extend the release workflow to build both minified release AAB and APK; verify both signatures against the owner-confirmed certificate and run the 16 KB check on both. Without production signing, upload a clearly named disposable release-rehearsal APK for device QA only.
- [x] Run the same minified release rehearsal automatically on relevant `main` pushes with a throwaway key, even if production secrets exist; reserve real-key signing for manual main dispatch, `play-release` and `v*` tags.
- [x] npm dependency installation and security-advisory gate passed.
- [x] Vitest suite passed.
- [x] TypeScript/Vite production build passed.
- [x] Reconcile release docs with current version/build; refresh release checklist with current CI evidence.
- [x] Final CI run 49043006302 passed on current main: listing/assets validator, npm audit gate, all 358 web tests including the failed-restore entitlement regression, Vite production build, Android Kotlin compilation and Robolectric/JVM unit tests.
- [x] Diagnose release rehearsal 49039853722: the custom checker falsely reported unaligned offsets because it used `ZipInfo.extra` (central directory) instead of the local ZIP header extra-field length. Fixed the offset calculation, limited ZIP-offset checks to APKs, and added Android's official `zipalign -c -P 16 -v 4` verification after signing. [Android 16 KB guidance](https://developer.android.com/guide/practices/page-sizes) · [zipalign command](https://developer.android.com/tools/zipalign).
- [x] Harden APK signer digest parsing across all production candidate workflows: capture `apksigner verify --print-certs` combined stdout/stderr and parse the SHA-256 digest robustly. Applied to Scrap Yard Simulator, ScrapRush, USA Commander, Eldmere, Sand & Steel and Bloomline.
- [x] Latest automatic release rehearsal 49042939051 passed R8 bridge retention, throwaway APK/AAB signatures, official APK zipalign and ELF alignment checks after the targeted Maven Central 429 retry; disposable APK artifact 16646001995 is available for physical-device QA only.
- [ ] Dispatch production mode only after owner confirms upload-key custody and configures all four secrets.
- [ ] Build and verify a production-key AAB through the release workflow after the owner confirms the original upload key and configures the four signing secrets.

Physical-device — owner acceptance (detailed checklist: [`play/DEVICE-ACCEPTANCE.md`](https://github.com/mindoblivion/ScrapYard-Simulator/blob/main/play/DEVICE-ACCEPTANCE.md)):
- [x] Add full physical-device acceptance checklist covering S24 + lower-end device, core machinery, forklift, vehicle processing, save/lifecycle, Yard Owner Pass purchase/refund and screenshot capture.
- [ ] Install release-signed build on a recent Android phone.
- [ ] Test first shift, all core jobs/machines, forklift, vehicle dismantling/crushing, foundry and progression.
- [ ] Test autosave, two-copy recovery, force-stop/relaunch and Android backup behavior.
- [ ] Test Yard Owner Pass purchase, pending payment, restore and refund.
- [ ] Test low-end device at Low graphics/30 FPS and recent device.
- [ ] Review Play pre-launch report after first track upload.

Play Console — owner/console:
- [ ] Confirm upload key custody and configure all four GitHub Actions secrets (`KEYSTORE_BASE64`, `STORE_PASSWORD`, `KEY_PASSWORD`, `UPLOAD_CERT_SHA256`).
- [ ] Create app/listing and complete declarations from `play/`; resolve the Play Billing **Financial info → Purchase history** Data Safety question before submitting the proposed no-collection answer (separate from the financial-services declaration).
- [ ] Create/activate `yard_owner_pass` at USD 4.99; add license testers.
- [ ] Upload production-key AAB to internal/closed testing.
- [ ] Complete applicable closed-test requirement (12 opted-in testers for 14 continuous days if account eligibility requires it).
- [ ] Request production access and stage rollout.

### Priority 2 — ScrapRush

**Repository:** `mindoblivion/ScrapRush`  
**Current main:** `15308984` — v1.3.7 / versionCode 24  
**Latest completed CI evidence:** [run 49077186435](https://github.com/mindoblivion/ScrapRush/actions/runs/49077186435) passed the new gameplay formula harness alongside existing regression gates. Added defensive normalization to salvage odds calculations and a deterministic formula harness covering XP, stage scaling, enemy unlocks, Scrap Storm, vendor prices, combat helpers, odds rounding and malformed odds. The fix passed full Android rehearsal [run 49077168898](https://github.com/mindoblivion/ScrapRush/actions/runs/49077168898), including the new formula harness, debug/release APK+AAB, disposable signer verification and 16 KB alignment. Workflow validations 49077194496 and 49077197054 also passed. Latest QA artifact [16660354134](https://github.com/mindoblivion/ScrapRush/actions/runs/49077168898/artifacts/16660354134) and debug APK 16660358907 are disposable-key only / NOT FOR PLAY; the separate manual production-upload workflow has not been dispatched.

Engineering:
- [x] Compare stale branches `ci/scraprush-i18n-harness-and-current-version` and `fix/release-metadata-and-ci-harnesses` against main. They are 99 and 121 commits behind respectively (both diverged); their unique changes are superseded CI/README/version metadata, so no cherry-pick or merge is needed.
- [x] Harden the manual production candidate workflow to verify both AAB and APK signer fingerprints against the documented upload certificate; run 49039903692 passed.
- [x] Save migration, localization/accessibility, save/performance, mobile-layout and gameplay formula harnesses passed in CI.
- [x] Debug APK and minified release rehearsal APK/AAB built.
- [x] Rehearsal signing and 16 KB native alignment passed.
- [x] Production-key workflow added with signer-fingerprint gate.
- [x] Corrected `ASSETS-README.md`: Salvage Chest is described as gameplay-earned, consistent with the no-IAP economy (commit `9f9101f2`).
- [x] Tightened Play checklist/Data Safety owner gates: publisher/contact/date on the live privacy policy must be confirmed for ScrapRush; Android Auto Backup treatment and final-AAB consistency must be reviewed before submission (commits `49a481c3`, `d2e2400a`).
- [x] v1.3.7 Spanish privacy footer now maps the current `TAP TO OPEN` label to Spanish; regression harness check added and passes (commit `64293843`).
- [x] Replaced brittle hard-coded version assertions with `tools/check_release_metadata.py`, which checks Gradle versionName/versionCode against changelog, README, Play checklist, device acceptance, Data Safety, privacy audit, signing custody and store listing. Both standard CI and production upload workflow invoke it (commits `66a063d6`, `ecb08da5`, `a22b5a0b`). The metadata validator passed in run 49072524644.
- [ ] Export the existing 1024×500 Canva feature graphic as PNG and commit to `store-assets/feature-graphic-1024x500.png`. Latest design: [ScrapRush Google Play feature graphic](https://www.canva.com/d/osvlL2cqY3qQXHE) (design ID `DAHdhk7yNPw`, 1024×500). Export remains an owner-side action because the connected Canva tools do not expose a file-export/download operation.
- [ ] Confirm the live privacy policy's developer name, contact email and effective date are correct for ScrapRush; then enter the verified policy/contact details and final Data Safety answers in Play Console.
- [ ] Configure production signing secrets only after verifying the original upload key/listing relationship.
- [ ] Build and verify the real production-key AAB.

Physical-device:
- [ ] Complete `play-readiness/DEVICE-ACCEPTANCE.md` on a physical phone.
- [ ] Capture eight genuine gameplay screenshots from v1.3.7.
- [ ] Verify touch, lifecycle, save recovery, privacy browser handoff, heat and frame pacing.

Play Console:
- [ ] Finish listing, declarations and artwork upload. The final Canva feature-graphic design has been located; only export/commit and Console upload remain.
- [ ] Upload signed AAB to the applicable test track.
- [ ] Complete closed test / production access requirement if applicable.

### Priority 3 — USA Commander

- [x] Re-audit current CI, package ID, manifest permissions, release workflow and store package.
- [x] Add native CI: Capacitor sync, Android unit tests, release lint, debug APK and release AAB build, plus Firebase-offline asset assertion.
- [x] Diagnose first native CI failure: Capacitor 8.6 compiles with Java 21; JDK 17 produced `invalid source release: 21`.
- [x] Correct CI toolchain to JDK 21.
- [x] Corrected native CI run 48989155789 passed: web typecheck/build, Android-only sync, Firebase-offline bundle assertion, Gradle unit tests, release lint, debug APK and release AAB build.
- [x] Add a follow-up CI assertion that the merged release manifest contains no INTERNET permission; run 48989434746 passed.
- [x] Add environment-based production signing support, a fingerprint-verified manual Play candidate workflow, signing custody documentation and physical-device acceptance checklist.
- [x] CI run 48989867388 passed after signing configuration and workflow changes.
- [x] Add ephemeral CI upload key + AAB fingerprint verification so the conditional Gradle signing path is tested without production secrets.
- [x] Latest current-main CI [run 49077560918](https://github.com/mindoblivion/USA-Commander/actions/runs/49077560918) passed the 16-case Node suite (nine save/migration + seven hull/repair), Android unit tests, release lint, debug/release APK+AAB, Firebase absence, signer verification, 16 KB and offline merged-manifest checks. CI artifact [16660494372](https://github.com/mindoblivion/USA-Commander/actions/runs/49077560918/artifacts/16660494372) is ephemeral-key only / NOT FOR PLAY. Device acceptance remains open; production signing and Play Console tasks are owner gates. Remaining test debt: combat/mission-flow and native lifecycle instrumentation need dedicated coverage.
- [x] Harden production release workflow to verify both the AAB and release APK signatures match `USA_COMMANDER_UPLOAD_CERT_SHA256` before uploading the candidate artifact.
- [ ] Manually dispatch `android-play-upload.yml` on `main` after the production upload key and `USA_COMMANDER_UPLOAD_CERT_SHA256` are configured; run 49012444456 was normal CI and does not exercise this manual-only upload workflow.
- [ ] Build production-key AAB and verify signer.
- [ ] Complete device acceptance: mission flow, controls, vehicle damage/repair, saves, performance and lifecycle.
- [ ] Complete listing, declarations, assets, testing and rollout.

### Priority 4 — Eldmere RPG

- [x] Reconcile the previous stale test-debt warning: `save-system`, `engine-combat` and `audit-loot-progression` compile and pass in the current `test:all` gate.
- [x] Verify current Android bundle workflow run 49011283341 and separate Playwright smoke run both passed.
- [x] Refresh stale release/device-test docs: current CI evidence is linked; device acceptance now uses the exact workflow artifact versionCode rather than assuming the old local default 103.
- [x] Harden Eldmere Android bundle workflow: require all four signing secrets together, verify AAB and APK certificate fingerprints, produce release APK for device QA, and add R8 mapping guard for the `EldmereAndroid.SaveBridge.exportSave` JavaScript bridge.
- [x] Android bundle run 49012620912 built and verified the disposable-key AAB/APK signatures; it exposed a quoting error in the R8 mapping script. Repaired the script and added `scripts/**` to the workflow trigger.
- [x] Run 49012859547 confirmed the class names remain stable but the guard missed ProGuard's source-line metadata on `exportSave`; widened the matcher to allow line metadata and print the relevant mapping lines.
- [x] Automatic main-push release rehearsal 49013560903 passed: throwaway release AAB/APK built and signed; R8 mapping confirms MainActivity, SaveBridge and exportSave are preserved.
- [x] Update release documentation to match the live validated suite.
- [x] Expand push/PR CI to run the complete `test:all` suite.
- [x] Latest current-main CI [run 49077778712](https://github.com/mindoblivion/eldmere-rpg/actions/runs/49077778712) passed `test:all` + Playwright smoke after casket/raid reward integrity fixes. Android rehearsal [run 49077778701](https://github.com/mindoblivion/eldmere-rpg/actions/runs/49077778701) passed full suites, debug APK, disposable-key release APK and R8 bridge guard at v1.1.0 / versionCode 156. [Rehearsal APK 16660881522](https://github.com/mindoblivion/eldmere-rpg/actions/runs/49077778701/artifacts/16660881522) is NOT FOR PLAY; production signing, physical-device acceptance and Console tasks remain open.
- [ ] Complete device acceptance: exploration, combat, quests, equipment, progression, saves and recovery.
- [x] Verify store icon (512×512) and feature graphic (1024×500) are present and documented; the old discrepancy is stale.
- [ ] Replace build-capture screenshots with genuine signed-build phone screenshots; produce production-key AAB and complete Console tasks.

### Priority 5 — Sand & Steel

- [x] Reconcile the stale 2026-11-20 state snapshot with current main; the old release/colosseum-60d branch is absent from current branch refs, so main is the only active release source.
- [x] Point Android device acceptance at authoritative `main`; document that the old release branch no longer exists.
- [x] Latest environment gate [run 49077854954](https://github.com/mindoblivion/Sand-and-Steel/actions/runs/49077854954) passed the full unit/surface suite and production build/startup asset check after fixing `.env.example` and `.gitignore` environment hygiene.
- [x] Branch audit: the old release/colosseum-60d ref is absent; all finishing-* branches are fully behind main; `fix/colosseum-entry-flow` is 18 ahead / 55 behind but its Colosseum routing, door panel and test work are already represented in main; the city-camera branch is 4 ahead / 801 behind and its old scene implementation is superseded. No merge candidate remains.
- [x] Reconciled the outdated October `SHIP.md` v1.0 scope with the owner-approved Nov 14 Colosseum-only reset; current launch target is the Android-first Colosseum career vertical slice. Racing expansion, broad city activities and other explicitly deferred systems are not release blockers. Existing prototypes are preserved (commit `334615ac`).
- [x] Node24 action-upgrade run 49011007056 passed typecheck, Biome, unit/surface, collision, combat and production-build checks, including the new hardware-tier tests.
- [x] Re-audit open issue #575: the old DPR+CPU conjunction finding is stale; main selects Swift from either <=4 GB RAM or <=4 logical cores, independent of display density. Added tests for RAM-only, CPU-only, high-DPR-only, missing signals and explicit player override; CI run 49011007056 passed.
- [x] Commented on issue #575 documenting the corrected detector and the still-open low-end hardware/policy gates.
- [x] Re-read issue #329: the initial S24 install/city smoke test is complete; remaining device acceptance includes save/restart, full duel, orientation, background/resume, offline mode, sustained heat/performance, UI safe areas, creator/loading and input release checks.
- [x] Verify the privacy-policy publisher/contact/date placeholders are resolved: repo source and shared hosted page both show Phatass, phatass731@gmail.com and December 11, 2026, with no placeholder markers.
- [ ] Reconcile Firebase Auth, user-initiated Google Drive backup, any diagnostics/Crashlytics flags and final dependencies against the live Data Safety declarations; the Drive file is created/read by the app, so confirm whether a user-initiated-transfer exception applies before selecting Shares = No. Owner must confirm final Play Console answers.
- [x] Keep release scope to the playable Colosseum vertical slice; unbuilt roadmap features are not release blockers.
- [x] Configure automatic throwaway-key Android release rehearsal on relevant `main` pushes; production secrets remain isolated to approved tag/manual release job. Initial auto-rehearsal 49013434679 exposed 11 stale workflow-structure assertions (tests still expected dispatch-only rehearsal); updated the trigger/security matrix and rerun 49013776882 is validating the new main-push path.
- [ ] Complete physical-device acceptance on the target phone: the environment gate is green, but low-end performance, duel/save/lifecycle, orientation, background/resume and safe-area behavior still require hands-on verification.
- [ ] Fix any controls, safe-area, lifecycle, save or performance defects.
- [ ] Produce production-key AAB and complete store listing/declarations/assets/testing.

### Priority 6 — Bloomline

- [x] Add GitHub Actions CI for Gradle/Android compilation, unit tests, lint, debug APK, release AAB and 16 KB alignment.
- [x] Update the stale scaffold README to describe the current 200-level / nine-biome game and separate release gates.
- [x] Validate campaign level metadata and solvability with the existing 200-level LevelValidationTest.
- [x] Remove unused Firebase AI/App Check, Google Services, Secrets, Room, Retrofit, OkHttp, Moshi, Coil and KSP dependencies; remove unimplemented Gemini metadata and API-key placeholder so v1 stays offline.
- [x] Add a merged release-manifest check for no INTERNET permission.
- [x] Add privacy, Data Safety, content-rating and store-listing drafts; publish privacy page source to the shared game-privacy repository.
- [x] Cross-check listing claims against source: 200 campaign levels, nine biomes, Daily Challenge, Zen Endless, auto-route, adjustable lane speed, Reduced Motion, large text, sound and haptics are present.
- [x] GitHub Pages build/deployment passed (run 48989526901); latest Android CI 49042835790 also verified the public privacy-policy URL is reachable. Owner must still confirm the publisher/contact details and policy accuracy before release.
- [x] Add production signing custody and physical-device acceptance documents plus a manual fingerprint-verified production AAB workflow; owner key and secrets are not yet configured.
- [x] Harden the manual release workflow to require all four signing secrets, build the release AAB, verify the expected certificate fingerprint, check the offline merged manifest and 16 KB compatibility, and upload a clearly marked disposable artifact when no production key is configured.
- [ ] Resolve Data Safety treatment of automatic Android Auto Backup: `allowBackup=true` and default empty rules may transfer eligible DataStore files to Google backup; privacy policy discloses it, but the proposed No-collection answer needs owner/policy confirmation.
- [x] Inventory shipped models, fonts and art in LICENSES.md; provenance is still unverified.
- [x] Trace asset history: all listed OBJ models, fonts, biome/valley images and launcher art were present in initial import commit 67b743bf; that proves when they entered the repo, not creator ownership or license. Updated LICENSES.md to make that distinction explicit.
- [x] First full CI run 48989679347 exposed missing local debug keystore; fixed by generating a disposable debug key.
- [x] First CI failure: generate disposable debug keystore; second CI failure: Robolectric SDK 36 requires JDK 21, not JDK 17.
- [x] Upgrade checkout/setup-java/setup-gradle/upload-artifact actions to Node 24-compatible releases.
- [x] CI run 48991057335 completed successfully: JDK21, unit tests, release lint, debug APK/AAB, offline manifest, ephemeral signer and 16 KB alignment; artifact-upload v7 verification run 49011387043 also passed.
- [x] Upgrade Bloomline's remaining artifact-upload actions to v7; run 49011387043 passed the final action set.
- [x] Extend CI and production upload workflow to verify the release APK signer matches the ephemeral/owner upload certificate, in addition to the AAB.
- [x] Fix APK verification tool lookup to use the Android SDK build-tools directory instead of assuming `apksigner` is on PATH.
- [x] Add explicit digest diagnostics for AAB, APK and ephemeral key after run 49039414982 showed a fingerprint mismatch; the AAB digest matched, but the APK digest parser returned empty. Capturing combined output and parsing the certificate digest fixed the false failure.
- [x] Latest Android CI [run 49077299522](https://github.com/mindoblivion/Bloomline/actions/runs/49077299522) passed the Int.MIN_VALUE seed regression, unit tests, release lint, debug APK/release AAB, offline manifest, privacy-policy reachability, APK alignment and native 16 KB checks. Artifact [16660588969](https://github.com/mindoblivion/Bloomline/actions/runs/49077299522/artifacts/16660588969) is ephemeral-key only / NOT FOR PLAY.
- [ ] Complete `LICENSES.md` provenance for all 7 OBJ models, both TTF fonts, biome images and launcher artwork; do not ship unverified assets.
- [ ] Create/export Play store icon and feature graphic, then capture genuine phone screenshots from the signed build.
- [ ] Validate gameplay loop, progression, saves, restore and accessibility.
- [x] Confirmed Gemini/AI is not part of offline v1; removed unimplemented capability declaration and all unused Firebase/App Check/Secrets dependencies.
- [ ] Verify package ID, signing config, assets, privacy policy, licenses and Play Console declarations.
- [ ] Complete physical-device acceptance and production-key AAB.

### Priority 7 — Hero's Trials: Horde Survivor

- [x] Recovered the original Base44 React/Vite game source into dedicated branch `recovery/base44-source-export` and draft PR #1; exported 128 source/config files. Recovery CI [run 49077488545](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49077488545) passed dependency install, ESLint, eight save/progression tests and Vite production build after disabling Base44 analytics/editor/HMR/navigation hooks. No Android wrapper or standalone backend yet.
- [ ] Recover/import the intended game source or explicitly re-scope the project.
- [ ] Select Android architecture and establish a reproducible build.
- [ ] Implement a complete playable loop, progression, content, save system, menus/tutorial and required assets.
- [ ] Add automated tests, Android CI, privacy/licensing documentation and store package.
- [ ] Only then begin device and Play Console release gates.

## Release definition of done

A game cannot be marked upload-ready until all are true:

1. Core gameplay loop is complete, stable, understandable and fun.
2. Required content and progression are present; no placeholder or broken screen blocks normal play.
3. Touch controls, pause/back behavior, lifecycle and accessibility are accepted on physical devices.
4. Saves persist and recover correctly across restart, force-stop and supported backup/restore paths.
5. Automated tests, static checks and Android release build pass on the current main commit.
6. Production AAB is signed with the correct Play upload key; package ID and versionCode are verified.
7. Native alignment, target API, permissions, privacy, data safety and content declarations are checked against the actual release binary.
8. Store listing, icon, feature graphic and genuine screenshots meet Play specifications and accurately represent the shipped game.
9. In-app products (if any) are active and purchase/pending/refund/restore behavior is tested.
10. Closed testing, production-access eligibility, pre-launch report and staged rollout are complete as required.

## Disposable device-QA artifacts

These artifacts are available for fresh-install testing on physical Android devices. **None is a production-signed Play upload candidate.** They use ephemeral or rehearsal keys; do not upload them to Play or expect them to update a production-key install.

| Game | Passing build | Device-QA artifact |
|---|---|---|
| Scrap Yard Simulator | [run 49078126283](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49078126283), v2.0 / vc155 | [Rehearsal APK — NOT FOR PLAY](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49078126283/artifacts/16661441466) |
| ScrapRush | [run 49077168898](https://github.com/mindoblivion/ScrapRush/actions/runs/49077168898), v1.3.7 / vc24 | [Rehearsal APK — NOT FOR PLAY](https://github.com/mindoblivion/ScrapRush/actions/runs/49077168898/artifacts/16660354134) |
| USA Commander | [run 49077560918](https://github.com/mindoblivion/USA-Commander/actions/runs/49077560918), version 1.0 / code 1 | [CI-only artifact — ephemeral key, NOT FOR PLAY](https://github.com/mindoblivion/USA-Commander/actions/runs/49077560918/artifacts/16660494372) |
| Eldmere RPG | [Android rehearsal 49077778701](https://github.com/mindoblivion/eldmere-rpg/actions/runs/49077778701), v1.1.0 / vc156 | [Rehearsal APK — ephemeral key, NOT FOR PLAY](https://github.com/mindoblivion/eldmere-rpg/actions/runs/49077778701/artifacts/16660881522) |
| Sand & Steel | [run 49075108191](https://github.com/mindoblivion/Sand-and-Steel/actions/runs/49075108191), Colosseum vertical slice | [Rehearsal AAB — NOT FOR PLAY](https://github.com/mindoblivion/Sand-and-Steel/actions/runs/49075108191/artifacts/16659791734) |
| Bloomline | [run 49077299522](https://github.com/mindoblivion/Bloomline/actions/runs/49077299522), version 1.0 / code 1 | [CI-only APK + AAB — ephemeral key, NOT FOR PLAY](https://github.com/mindoblivion/Bloomline/actions/runs/49077299522/artifacts/16660588969) |

For each artifact, follow that game's device-acceptance checklist and record the exact commit, version, device, results and defects. A successful rehearsal does not equal physical-device acceptance.

## Work log

| 2026-12-12 | Cross-repository | Verified there are no open PRs across the seven audited game repositories. | Stale branches reviewed selectively; no unreviewed merge was performed |

| Date | Repository | Change / evidence | Result |
|---|---|---|---|
| 2026-12-12 | Scrap Yard Simulator | PR #64 merged; hardened Play Billing authoritative-state handling, stale-price clearing, failed-restore regression coverage, production signer fingerprint gate, release APK/AAB verification, physical-device checklist, corrected 16 KB checker + official zipalign gate, production APK signer parser and EN/ES purchase-token privacy disclosure. | Release rehearsal 49040487086 passed all release gates; standard CI 49040737754 is validating latest Data Safety docs; Pages deployment 49042136902 passed |
| 2026-12-12 | ScrapRush | Added production APK fingerprint verification to manual upload workflow and ephemeral CI rehearsal; corrected store asset inventory, marked promo video optional, linked latest 1024×500 Canva feature graphic and pinned device-QA artifact. | Android CI 49040810407 passed all harnesses, AAB/APK signature checks and 16 KB alignment; disposable device artifact is available; feature-graphic export, production-key AAB and genuine screenshots remain owner actions |
| 2026-12-12 | USA Commander | Native CI exposed JDK17 vs Capacitor8 Java21 requirement; corrected. Added no-INTERNET assertion, listing draft, production signing, robust AAB/APK fingerprint checks, 16 KB ELF/ZIP verification, signing custody and device acceptance docs. | CI 49040635123 passed; AAB/APK contain no native `.so`, APK zipalign verification succeeded; manual production upload still requires owner dispatch and signing secrets |
| 2026-12-12 | Eldmere | CI runs full regression suites; automatic main release rehearsal builds APK+AAB, requires four secrets for production, captures apksigner output robustly, verifies both signers and protects R8 save bridge. | CI 49040459872 and release rehearsal 49040459799 passed; R8 mapping confirms MainActivity, SaveBridge and exportSave preserved |
| 2026-12-12 | Sand & Steel | Fixed stale state/device acceptance docs; verified old release branch absent; corrected hardware-tier regression tests and issue #575; hardened production APK signer digest parsing; rewrote Play listing draft to describe only the current Colosseum vertical slice. | Environment gate 49041280403 passed; rehearsal 49040465599 passed with 16 KB ELF check and APK signer verification; device/policy gates remain |
| 2026-12-12 | Bloomline | Added Android CI and release docs; removed unused online/data SDKs for offline v1; fixed debug keystore and Robolectric JDK21 mismatch; upgraded artifact upload v7; added 16 KB alignment and APK signer checks; identified both bundled fonts as SIL OFL 1.1, bundled the license texts and added an in-app Open-source Licenses screen. | CI 49039788788 passed before the license UI; run 49042619059 validates the new screen. Remaining blockers: 7 OBJ models, biome/valley images and launcher art provenance; missing store graphics and physical-device tests |
| 2026-12-12 | Hero's Trials | Verified placeholder-only repository and replaced stale README with recovery/rebuild plan. | No code or Android build exists yet |

| 2026-12-12 | Cross-repository CI | Upgraded active game workflows to Node24-compatible first-party actions; standardized production APK certificate-output parsing and added USA Commander 16 KB ELF/ZIP checks. Hero's Trials remains placeholder-only and has no workflow. | Passed: ScrapRush 49040810407; USA Commander 49040635123; Sand & Steel 49040465599; Eldmere 49040459872 + release 49040459799; Bloomline 49039788788; Scrap Yard Simulator release 49040487086. Latest Scrap Yard standard CI 49043006302 passed; release rehearsal 49042939051 also passed with the disposable key. |

Update this board whenever a task changes state. Keep human/device/Console work explicitly separate from code and CI work.

| 2026-12-13 | USA Commander | Re-ran current main CI after the signer/16 KB gates, refreshed device-QA artifact links, and clarified that all five production signing secrets are required while CI artifacts use ephemeral keys. | CI 49043039418 passed web/native checks, AAB/APK ephemeral signatures, offline manifest and 16 KB validation; production signing and physical-device acceptance remain owner gates |

| 2026-12-13 | Eldmere | Refreshed release checklist with latest current-main CI evidence; verified latest full test suite and Playwright smoke pass. Production signing remains owner-only. | CI 49041521954 passed `test:all` + Playwright smoke; rehearsal 49040459799 remains the latest minified APK/AAB device-QA artifact (versionCode 146, NOT FOR PLAY) |

| 2026-12-13 | Sand & Steel | Rechecked current open release issues and latest Android evidence. The privacy-policy file now contains publisher/contact/date values and the Dec 12 issue comment records the placeholder fix; owner confirmation and broader Firebase/Drive Data Safety classification remain open. | Environment gate 49041575573 passed; Android rehearsal 49040465599 passed. Physical low-end profiling, full device acceptance, production signing and Play Console declarations remain outstanding. |

| 2026-12-13 | Bloomline | Refreshed device-QA instructions to the latest passing CI artifact; verified the latest run enforces bundled OFL font notices and public privacy-policy reachability. | Android CI 49042835790 passed all automated gates. Still blocked by unknown commercial provenance for seven OBJ models and bundled art, missing Play icon/feature graphic/screenshots, unverified production signing, device QA and the Android Auto Backup/Data Safety review. |

| 2026-12-13 | ScrapRush | Refreshed the internal Play checklist and privacy audit so the current live policy's URL reachability is not mistaken for confirmation of the publisher/contact/effective-date details for this specific app. | CI 49040810407 remains the latest code build and passed all harnesses/signing/alignment checks; v1.3.6 remains blocked on production signing, feature graphic export, real device QA/screenshots and owner-confirmed Play declarations |

| 2026-12-13 | Scrap Yard Simulator | Tightened the Data Safety audit: separated on-device saves, Android Auto Backup and Google Play Billing; documented that the Billing SDK receives a purchase token and sends it to Google Play for acknowledgement, so the old blanket No-collection answer must not be submitted without resolving Purchase history. Flagged privacy-policy wording for EN/ES reconciliation if Purchase history is declared. | Latest CI 49043006302 and release rehearsal 49042939051 remain green; Data Safety/Play Billing classification, production signing secrets, device acceptance, store assets and closed testing remain release gates |

| 2026-12-13 | Cross-repository release audit | Rechecked open issues and pull requests across all seven game repositories. Six projects have no open issues or PRs; Sand & Steel retains only #575 (low-end performance/Play policy) and #329 (physical-device acceptance). Refreshed CI/device artifact evidence for USA Commander, Eldmere, Bloomline and Sand & Steel; ScrapRush and Scrap Yard continue release rehearsals. | Latest verified: ScrapRush CI 49072524644 + Android rehearsal 49072557398 in progress; Scrap Yard CI 49072171132 + release rehearsal 49072171138 passed (newer pair 49072637462/465 in progress); USA Commander CI 49070681568; Eldmere CI 49071674604 + Android rehearsal 49071674546; Sand & Steel environment gate 49072230057 + previous rehearsal 49040465599; Bloomline CI 49042835790. Hero's Trials remains a README-only placeholder with no workflow or build. |

| 2026-12-13 | Scrap Yard Simulator | Corrected the English and Spanish privacy policy in the app repository and hosted Pages source to distinguish offline gameplay/local saves from Google Play Billing product queries, purchase records and acknowledgement traffic. Updated page metadata, recommended Purchase history disclosure, and audited 23 candidate feature/CI branches against current main. | GitHub Pages deployment for both languages succeeded on run 49071675564; later meta-description deployment is queued (49071848405). Latest app CI after policy/Data Safety updates is queued (49071855203); previous CI 49071044427 passed. No branch was safe to merge directly: all 23 reviewed candidates are diverged or behind current main by 182–387 commits; preserve for selective review rather than merging stale histories. |

| 2026-12-13 | ScrapRush | Corrected the asset ledger's Salvage Chest wording to gameplay-earned; tightened Data Safety and Play checklist wording so privacy publisher identity and Android Auto Backup are explicit owner-verification gates. Updated the release board to current main `4d89e721`. | Docs commits `9f9101f2`, `49a481c3`, `d2e2400a`, `4d89e721`; code is unchanged, so latest applicable Android CI remains 49040810407 (passed). Production-key AAB, verified privacy identity, device acceptance, feature graphic export, screenshots and Console/closed-test gates remain outstanding. |

| 2026-12-13 | Sand & Steel | Added an issue #575 audit comment documenting the resolved privacy-policy placeholder subtask, updated Firebase/Drive/Crashlytics Data Safety analysis and passing Environment gate; issue remains open for physical low-end profiling, final AAB disclosure verification and full Console acceptance. | Environment gate 49070873617 passed on `5fd8e8a4`; Android device-QA rehearsal 49040465599 remains disposable-key only. |

| 2026-12-13 | Scrap Yard Simulator | Fixed a CI coverage gap: the Android release workflow now triggers on every `play/**` change, not only the two validator scripts. This ensures future edits to English/Spanish privacy policies and Data Safety/release documents rerun the listing and privacy checks before Android release packaging. | Workflow change `e28bb2d0`; CI 49072171132 and Android release rehearsal 49072171138 both passed. Release artifact versionName 2.0 / versionCode 136 is disposable-key only; production AAB was skipped because owner signing secrets are absent. Follow-up docs-only main `4a428a57` triggered CI 49072637462 and rehearsal 49072637465. |

| 2026-12-13 | ScrapRush | Promoted current main to v1.3.7/versionCode 24; corrected the Spanish privacy footer translation and added a regression assertion. The first v1.3.7 CI attempt passed all 400 harness checks but exposed stale workflow metadata assertions for v1.3.6/vc23; updated both standard and production-upload workflows to v1.3.7/vc24. | Current validation runs 49072418826 (CI) and 49072421657 (Android release rehearsal) are in progress. No production-key AAB or physical-device acceptance yet. |

| 2026-12-13 | ScrapRush | Added dynamic release metadata validation to prevent version drift between Gradle, changelog, README, Play checklist, device acceptance, Data Safety, privacy audit, signing custody and store package. Replaced hard-coded v1.3.7 workflow assertions; added Play/store docs to CI path filters. Corrected provisional Data Safety wording and marked publisher/contact details as owner-confirmation gates. | Run 49072524644 passed all four harnesses + metadata validation; Android rehearsal 49072557398 passed release build, ephemeral signature verification and 16 KB checks. Artifact 16658806511 is disposable-key only. |

| 2026-12-13 | Scrap Yard Simulator | Refreshed physical-device instructions to the latest successful disposable release artifact (versionName 2.0 / versionCode 136) and updated release checklist with current CI/rehearsal evidence. | Run 49072171132 CI and 49072171138 Android release rehearsal passed; new runs 49072637462/49072637465 are queued to validate the documentation refresh. Artifact 16658915685 is for device QA only, not Play. |

| 2026-12-13 | Sand & Steel | Refreshed the Data Safety document's source baseline to current `main` after the policy review. The updated Environment gate passed; issue #575 remains open for physical low-end profiling, final AAB disclosure verification and Play Console completion. | Environment gate 49072230057 passed on `ced207b1`; latest Android rehearsal remains 49040465599, disposable-key only. |

| 2026-12-13 | USA Commander | Updated physical-device acceptance instructions to the latest passing CI artifact (run 49070681568, commit `4d4bf19d`, artifact 16656964874). No game code changed. | Latest CI passed. Production upload secrets/key fingerprint, package ID confirmation before first upload, real-device QA, store screenshots and Play Console declarations remain owner gates. |

| 2026-12-13 | Eldmere RPG | Refreshed `DEVICE_TEST.md` and `RELEASE.md` to the latest green CI and Android rehearsal. Confirmed latest Android job passed all suites, disposable release signing and R8 WebView bridge checks; QA APK is versionCode 149. Audited non-main branches: three branches are substantially behind/diverged (12/41, 1/116 and 3/173 ahead/behind); none was merged because they conflict with current main and require selective cherry-pick/review, not blind merge. | CI 49071674604 passed; Android rehearsal 49071674546 passed; artifact 16658706052 is disposable-key only. Production signing, physical device acceptance, genuine screenshots, store art upload and Console/closed testing remain outstanding. |

| 2026-12-13 | Cross-repository continuation | Updated USA Commander device acceptance to the latest passing CI artifact and Eldmere release/device documentation to versionCode 149. Rechecked Scrap Yard Simulator v2.0 / vc136 release rehearsal and confirmed EN/ES privacy policy Billing disclosure checks pass; newer validation runs are in progress. | USA Commander 49070681568 passed; Eldmere 49071674604 + 49071674546 passed; Scrap Yard latest completed 49072171132 + 49072171138 passed; run 49072637462/465 still in progress. |

| 2026-12-13 | ScrapRush | Updated the Play checklist with the completed v1.3.7/vc24 CI + Android rehearsal evidence and added the current disposable QA artifact to device acceptance instructions. | Base release validation passed (49072524644 + 49072557398). Documentation-only refreshes are being validated by runs 49072925622 and 49072930112; production signing, privacy identity confirmation, physical device acceptance and store assets remain outstanding. |

| 2026-12-13 | Bloomline | Corrected the Data Safety answer sheet so the collection, encryption and deletion answers are explicitly pending until Android Auto Backup treatment is resolved; the prior table's unconditional "No" contradicted its own backup review note. No Android behavior changed. | Source CI 49042835790 remains green for the code baseline; this documentation change still requires CI revalidation. Seven OBJ/biome/launcher asset groups remain uncleared, alongside store exports, production signing and physical-device QA. |

| 2026-12-13 | Bloomline | Corrected the Data Safety table to avoid presenting an unconditional "No" while Android Auto Backup treatment remains unresolved. Fixed Android CI push/PR path filters so changes to privacy, Data Safety, licenses, store listing, device acceptance, signing docs and store assets trigger full release validation. | Workflow/doc commit 69a92d69; Android CI run 49073044349 queued. Seven OBJ/biome/launcher asset groups remain uncleared; production signing, store exports and device acceptance remain owner gates. |

| 2026-12-13 | USA Commander / Eldmere RPG | Revalidated documentation-only updates: USA Commander device-QA artifact refresh and Eldmere release/device checklist refresh. | USA Commander CI 49072715778 passed; Eldmere CI 49072814051 passed both build and Playwright smoke. No production signing or physical-device acceptance was performed. |

| 2026-12-13 | Bloomline | Cleared all seven OBJ meshes after inspecting `tools/blender/generate_bloomline_assets.py`: each mesh is built from Blender built-in primitives and explicit mesh operations with no imported third-party geometry. Updated the license ledger and approval checklist; biome/valley images and launcher artwork remain unverified. | License-ledger update triggered Android CI run 49073121941; previous code CI 49042835790 passed. Data Safety backup review remains pending. |

| 2026-12-13 | ScrapRush | Confirmed both documentation-refresh Android builds passed after updating the v1.3.7/vc24 Play checklist and disposable QA artifact references. | CI runs 49072925622 and 49072930112 passed; latest full v1.3.7 release rehearsal 49072557398 passed, artifact 16658806511 is ephemeral-key only. |

| 2026-12-13 | Scrap Yard Simulator | Targeted branch hygiene review: repository has 54 branches. Compared 10 active-looking fix/CI/dependency branches with current main; each is 215–249 commits behind and only 1–7 commits ahead. Main already contains the corresponding save-picker timeout/callback handling, IndexedDB recovery, restored-state sanitization, forklift wear behavior and vehicle-shell mass-conservation logic. No stale branch was merged or cherry-picked; equivalent work is already represented on main, and blind merges would reintroduce old baselines. | Current main remains under CI + Android release validation (49073128075 / 49073128070); latest completed v2.0/vc136 rehearsal 49072171138 passed, artifact is ephemeral-key only. |

| 2026-12-13 | Bloomline | Full Android CI passed after the Data Safety clarification, privacy-policy wording/date update, procedural OBJ provenance clearance and CI path-filter fix. The public GitHub Pages deployment also completed successfully. | Android CI 49073237535 passed all tests/lint/package/privacy/manifest/alignment/signing checks; artifact 16659465734 is CI-only/NOT FOR PLAY. Public policy deploy 49073239574 succeeded. Android Auto Backup Data Safety classification and two image groups' provenance remain unresolved. |

| 2026-12-13 | USA Commander | Targeted branch audit: five non-main branches are stale/diverged (1–9 commits ahead, 65–187 behind). Confirmed current `main` already contains the cloud campaign snapshot and local-save hydration gate from the old web-cloud branches. The 3D city-explorer branch is a separate experimental editor scaffold; Base44 setup branch is obsolete for the Android v1 release scope. No blind branch merge was justified. | Current Android build/CI remains green: latest CI 49072715778 passed; production signing, package ID confirmation, device QA and Play listing remain owner gates. |

| 2026-12-13 | Sand & Steel | Targeted branch audit: seven `finishing-*` branches are fully behind current main (154–185 commits) with no unique commits. `fix/colosseum-entry-flow` is 18 commits ahead / 51 behind but current main already contains the gate panel and Enter the Colosseum interaction. `fix/city-camera-relative-strafe-direction` is 4 ahead / 797 behind; current CityHubScene already computes camera-relative forward/right movement inline. No branch was merged because the intended behavior is already present on main and these branches are stale. | Environment gate 49072230057 passed; physical-device acceptance and low-end profiling remain open in issues #329 and #575. |

| 2026-12-13 | Scrap Yard Simulator | Latest CI run 49073128075 passed both web and Android compile jobs on main; Android release rehearsal 49073128070 is still executing its disposable-key minified release build. | Android release rehearsal not yet complete; previous completed rehearsal 49072171138 passed at versionCode 136. Billing Purchase history classification and Auto Backup sharing treatment remain owner-confirmation gates. |

| 2026-12-13 | Scrap Yard Simulator | Latest Android release rehearsal completed successfully on main commit `e9a522a0`: v2.0 / vc142 minified release APK passed disposable signing, R8 JS bridge/Billing retention and 16 KB checks; updated device acceptance and release checklist to artifact 16658752052. | CI 49073128075 passed; Android rehearsal 49073128070 passed. Documentation refresh validation runs 49073544836 and 49073547840 are queued/in progress. Production signing and owner Data Safety confirmation remain unresolved. |


| 2026-12-13 | Scrap Yard Simulator | Completed the documentation-refresh validation after updating the v2.0 / versionCode 142 device-acceptance and release-checklist evidence. | CI 49073547775 passed web validation plus Android compile/JVM tests; Android release rehearsal 49073547840 passed. Existing disposable artifact 16658752052 remains NOT FOR PLAY; production-key signing and owner Data Safety confirmation remain blockers. |

| 2026-12-13 | Bloomline | Refreshed device acceptance evidence to CI 49073237535 / artifact 16659465734 and corrected the candidate label so it no longer implies a production-signed build. Clarified that Google's direct-to-cloud backup FAQ does not conclusively resolve Android Auto Backup classification. | Android CI 49073828549 passed after the documentation corrections. Production signing, physical-device QA, icon/feature graphic/screenshots, Android Auto Backup owner classification and provenance for biome/valley plus launcher artwork remain open. |


| 2026-12-13 | ScrapRush | Corrected stale v1.3.7 Play checklist evidence: it had still described CI/rehearsal proof from v1.3.6 despite the v1.3.7 candidate already passing. Checklist now links standard CI 49072524644 and Android rehearsal 49072557398, clearly labels artifact 16658806511 disposable/NOT FOR PLAY, and separates production-key signing from QA. Also expanded the Android workflow pull-request path filters to include play-readiness docs, store assets, changelog and README so release-document changes receive CI validation on PRs. | Checklist refresh commit `2dd2301b`; CI 49074293403 started. PR-filter fix commit `e5e2e62d`; CI 49074317309 started. Both validation runs are being monitored; no production-key AAB or physical-device acceptance yet. |


| 2026-12-13 | Eldmere RPG | Corrected the release checklist's stale CI pointer to the latest successful current-main run 49072814051; confirmed the v1.1.0 / versionCode 149 Android rehearsal artifact remains the current disposable device-QA candidate. | Documentation refresh commit `a1e129b3`; CI 49074358072 is running both full test/build and Playwright smoke. Production signing, physical-device acceptance and Play Console/store tasks remain open. |

| 2026-12-13 | ScrapRush | Fixed a second release-process gap by adding `play-readiness/**`, `store-assets/**`, CHANGELOG and README to the Android workflow's pull-request path filters, matching the push coverage. The Play checklist now reflects successful v1.3.7 / vc24 CI 49072524644 and release rehearsal 49072557398 instead of stale v1.3.6 evidence. | Checklist refresh validation 49074293403 and workflow-filter validation 49074317309 are both running; production-key signing, owner Data Safety/publisher confirmation, device acceptance and store asset export remain open. |


| 2026-12-13 | Scrap Yard Simulator | Corrected `play/DATA_SAFETY.md`: the top-level worksheet no longer says “No” while its own billing review warns not to submit that answer. Collection, encryption and deletion answers are now explicitly pending until the final Play Billing Purchase history and Android Auto Backup classifications are verified against the release binary and Console form. | Commit `889400d4`; release docs validation status not yet confirmed. No game behavior changed. Production signing, device acceptance and Play Console declarations remain owner gates. |


| 2026-12-13 | Sand & Steel | Reconciled release issue #575 with current `main`: Swift has no real-time shadow pass, zero dust and five ambient service NPCs; the opt-in city profiler and its metrics are documented. Corrected the stale claim that Swift still renders a 512px shadow map. Kept #575 and #329 open because real low-end device measurements, lifecycle/gameplay acceptance and Play Console evidence are still absent. | Source-level and CI evidence only; Environment gate 49072230057 passed. No FPS gain or physical-device acceptance claimed. |


| 2026-12-13 | Cross-repository validation | Confirmed ScrapRush's two latest documentation/workflow changes passed Android CI (49074293403, 49074317309), and Eldmere's release checklist correction passed both build/test and Playwright smoke (49074358072). Found and corrected a stale second CI/rehearsal evidence block in Scrap Yard Simulator's release checklist; also corrected the Data Safety worksheet so unresolved Billing/backup classifications cannot be mistaken for a final “No” declaration. | Scrap Yard Simulator validation runs 49074577578/49074577642 and 49074732624/49074732789 are in progress; no production signing or physical-device acceptance is claimed. |


| 2026-12-13 | Scrap Yard Simulator | Updated physical-device acceptance and release checklist to the latest successful v2.0 / versionCode 147 Android rehearsal, replacing stale vc142 evidence. | Standard CI 49074754937 and Android release rehearsal 49074754948 passed; device-QA artifact 16659134913 is disposable-key only / NOT FOR PLAY. The documentation refresh is being validated. |


| 2026-12-13 | Cross-repository validation | ScrapRush's latest v1.3.7 disposable QA artifact references were refreshed and both validation runs passed; Bloomline's device-QA artifact reference was refreshed and Android CI passed; Scrap Yard Simulator advanced to a passing v2.0 / vc147 rehearsal and its device/release docs were refreshed. | ScrapRush 49074851685/49074856097 passed; Bloomline 49074828809 passed; Scrap Yard Simulator 49074754937/49074754948 passed. New docs-only validations remain underway for Scrap Yard Simulator. |


| 2026-12-13 | Hero's Trials: Horde Survivor | Corrected the recovery assessment after locating the original Base44 app, confirming its hosted project reports ready, and inspecting its React/Vite game source tree. Updated README and added a source recovery/migration plan. The game is no longer classified as lost/empty, but the GitHub repository still has no exported implementation or Android build. | Source recovery confirmed; full export, Base44 decoupling, offline game tests, Android CI, policy and device gates remain. |


| 2026-12-13 | Hero's Trials: Horde Survivor | Exported the recoverable original Base44 source (128 files) into a dedicated branch and opened draft PR #1; updated migration record. The original hosted app remains untouched. | Source preservation is complete for the inspected project tree. PR review, dependency install/build, Base44 decoupling, gameplay tests, Android packaging, policy and device acceptance remain. |


| 2026-12-13 | Cross-repository continuation audit | Rechecked branch ancestry and open PRs across all seven game repositories. No feature branch is a clean merge candidate: Scrap Yard branches are substantially behind/diverged, ScrapRush's two remaining branches are 99/121 commits behind, USA Commander and Eldmere branches are stale/diverged, Sand & Steel finishing branches are behind and its Colosseum branch is 55 commits behind with relevant work represented on main, Bloomline has only main, and Hero's Trials draft PR #1 is a source-recovery review rather than a release-ready change. | No stale branch was bulk-merged or deleted. Corrected the Hero's Trials PR inventory statement and recorded the USA Commander test-coverage gap; owner/device/Console gates remain open. |

| 2026-12-13 | Scrap Yard Simulator / Sand & Steel | Clarified Scrap Yard Simulator's README disclosures for Billing permissions and optional Android system backup; aligned Sand & Steel's SHIP.md with the current Colosseum-only release decision. | Scrap Yard docs-only commits `803df0e0` and `a555240a`; Sand & Steel scope amendment `334615ac`. No app behavior changed. |

| 2026-12-13 | USA Commander | Replaced the misleading “Gradle unit tests passed” signal with a real regression suite for save migration and corruption recovery. Added nine Node built-in tests covering invalid payloads, cash validation, legacy setting migration, settings clamping, strike-asset duplicate/default merging, theater merging, vehicle upgrade sanitization, persisted directive/blueprint progress and calibration flags. Wired `npm test` into regular CI and the manual production-upload gate without adding dependencies. | The new `npm test` step passed in run 49076251286; Gradle unit tests, release lint and APK/AAB packaging are still in progress. Production signing and device acceptance remain owner gates. |

| 2026-12-13 | USA Commander | Confirmed the new save-migration regression suite and full Android CI passed on main commit `da60f5b5`. The build produced CI-only artifact 16659693758; it is signed with an ephemeral key and must not be uploaded to Play. | Run 49076251286 passed `npm test`, Gradle unit tests, release lint, debug/release APK+AAB packaging, Firebase absence, signer verification, 16 KB compatibility and offline merged-manifest checks. Remaining test debt is combat/mission-flow and native lifecycle instrumentation. |

| 2026-12-13 | Hero's Trials: Horde Survivor | Added a provisional GitHub Actions validation workflow to the recovered Base44 export branch. The first typecheck attempt exposed 759 diagnostics from the existing `checkJs` configuration; the workflow now runs ESLint and the Vite production build. The first lint run found nine unused imports, which were removed from five game UI files. Migration notes flag Base44 analytics/visual-edit hooks. | Initial runs 49076466472/49076467444 failed at typecheck and run 49076614720 failed at lint before the unused-import cleanup; PR validation run 49076726275 passed dependency installation, ESLint and the Vite production build from a clean checkout; duplicate push run 49076725071 is still completing. The source has no lockfile, remains Base44-coupled, and is not an Android release candidate. |

| 2026-12-13 | Hero's Trials: Horde Survivor | Removed nine unused imports from five recovered game UI files. The corrected provisional pipeline now passes ESLint and the Vite production build on the draft recovery PR; the recovery checklist distinguishes the 128-file source/config export from the missing media asset directory. | PR run 49076726275 passed. The source still has no lockfile, retains Base44 auth/entities and analytics hooks, and has no Android wrapper; this is not a Play-ready build. |

| 2026-12-13 | ScrapRush | Hardened salvage odds conversion against null/empty arrays, negative/non-finite weights and unnormalized probability inputs; added deterministic gameplay formula regression coverage and wired it into both standard Android CI and the production upload gate. | Formula harness + fix + CI runs 49077186435, 49077168898, 49077194496 and 49077197054 are in progress. Production signing, genuine device acceptance, Play assets and policy-owner confirmation remain outstanding. |

| 2026-12-13 | Hero's Trials: Horde Survivor | Hardened local save handling with schema normalization, isolated defaults, recovery from a prior valid backup, safe gold transactions, idempotent unlocks/upgrades and validated run-stat updates. Added eight dependency-free Node regression tests and made them a required source-snapshot CI step. | Clean-checkout source lint/build previously passed on 49076726275. Save regression pipeline 49077109842 passed lint, all eight local save/progression tests and Vite production build. A subsequent recovery config change disabled four Base44 builder/tracking hooks; clean validation run 49077488545 passed dependency install, ESLint, all eight save/progression tests and Vite production build. Base44 auth/entity decoupling, reproducible lockfile, media inventory, offline run-loop validation, Android packaging and Play/device gates remain open. |

| 2026-12-13 | Bloomline | Fixed signed-integer overflow in deterministic seed generation: Kotlin `abs(Int.MIN_VALUE)` remains negative and could create invalid alphabet/list indices. Replaced unsafe absolute-value modulo operations with `Math.floorMod` and added a regression test using `Int.MIN_VALUE`, stable daily seeds and deterministic custom spawn sequences. | CI run 49077299522 is in progress. Previous Android CI 49074828809 passed; production signing, final store assets, policy/Data Safety owner verification and physical-device acceptance remain open. |

| 2026-12-13 | ScrapRush | Confirmed salvage-odds hardening passed the complete Android release rehearsal, including debug/release APK+AAB builds, disposable signer verification and 16 KB native alignment. | Android rehearsal run 49077168898 passed. The new deterministic formula harness remains under standard CI run 49077186435 and production upload gate/rehearsal runs 49077194496/49077197054; artifacts remain ephemeral-key only / NOT FOR PLAY. |

| 2026-12-13 | ScrapRush | Confirmed the new gameplay formula regression harness passed in standard Android CI after the salvage-odds normalization change. | Standard CI runs 49077186435 and 49077194496 passed; Android workflow-change validation 49077197054 passed. The separate manual production-upload workflow has not been dispatched. Previous full release rehearsal 49077168898 passed. |

| 2026-12-13 | Hero's Trials: Horde Survivor | Disabled Base44 analytics, visual-edit, HMR and navigation-notifier hooks in the recovered Vite config while retaining the SDK compatibility plugin. This reduces unnecessary builder instrumentation but does not remove Base44 auth/entity or remote backend dependencies. | Previous source gate 49077109842 passed lint, eight save/progression tests and Vite build. Validation after the config change is pending in run 49077488545. |

| 2026-12-13 | USA Commander | Expanded automated regression coverage beyond save migration to include hull durability and repair economy: armor scaling, level clamping, missing-vehicle fallback, repair-fee rounding/cap/invalid inputs and redeploy/field-repair timing. `npm test` now runs 16 dependency-free Node tests and remains required by standard CI and the production upload gate. | Prior save suite and Android build passed in run 49076251286. Expanded suite validation is queued in runs 49077554359/49077560918. Combat/mission-flow and native lifecycle instrumentation remain future coverage. |

| 2026-12-13 | Eldmere RPG | Fixed a reward duplication/exploit path in casket opening. `openCasketItem` now exits unless the supplied ID is a casket and the player successfully removes one from inventory; stale/repeated prompts can no longer mint rewards. Added regression coverage for absent caskets, guaranteed rewards, random-pool rewards and non-casket IDs. | Full `test:all` + Playwright smoke validation runs 49077610841/49077616461 are in progress; previous release baseline 49074358072 passed. Android production signing, genuine device acceptance and Play Console gates remain open. |

| 2026-12-13 | Bloomline | Confirmed the signed-integer edge-case regression passed the complete Android CI gate: unit tests, release lint, debug APK/release AAB, privacy-policy reachability, offline manifest, 16 KB compatibility and disposable signer verification. | Run 49077299522 passed; artifact uses an ephemeral CI key and is NOT FOR PLAY. Physical-device acceptance, production signing, final assets and owner-confirmed Play declarations remain open. |

| 2026-12-13 | Hero's Trials: Horde Survivor | Confirmed the recovery branch still passes clean dependency installation, ESLint, eight save/progression regression tests and Vite production build after disabling Base44 builder/tracking hooks. | Run 49077488545 passed. The game is still not standalone or Android-ready: Base44 auth/entities, lockfile, media provenance, offline gameplay loop, packaging, policy and device gates remain. |

| 2026-12-13 | Eldmere RPG | Casket inventory-gate fix passed smoke/build validation (49077617143). A further reward audit fixed Theatre of Thorns overflow: the guaranteed 50,000 coins, four Dawnlight Brews and two Super Combat Potions now go to the bank when inventory is full instead of being lost. Added four regression checks for full-inventory payout and one-time claim. | Casket no-free-reward fix passed smoke/build in run 49077617143. Theatre of Thorns full-inventory reward delivery passed run 49077704207. The expanded casket full-inventory reward-banking regression is pending in run 49077778701. |

| 2026-12-13 | USA Commander | Confirmed the expanded 16-test suite (nine save/migration + seven hull/repair tests) passed with the full web/native Android release verification. | CI run 49077560918 passed. Production-key signing, Play upload, device acceptance and store assets remain owner gates. |

| 2026-12-13 | Scrap Yard Simulator | Confirmed the v2.0 / vc149 docs-refresh validation passed Android compilation and web checks; the companion release build is still running. | CI run 49076949260 passed both android-compile and web jobs; release rehearsal 49076949233 passed. CI artifact/signing status is separate from production signing and Play acceptance. |

| 2026-12-13 | Eldmere RPG | Fixed casket overflow delivery as well: after requiring successful casket removal, all guaranteed runes/coins and the random pool item now use a common inventory-or-bank grant path. Added a full-inventory test verifying the casket is consumed and every reward component is preserved across inventory + bank. | Theatre of Thorns overflow suite passed in run 49077704207. Casket full-inventory regression passed in smoke/build run 49077778712; the Android bundle rehearsal also passed in 49077778701 (debug APK + disposable-key release APK; no production key was available). |

| 2026-12-13 | Sand & Steel | Fixed the failing mobile text-fit/environment hygiene gate: .env.example contained unused VITE_APP_TITLE and GEMINI_API_KEY entries, while .gitignore did not exclude local .env files. Removed the unused template variables, documented that no environment variables are required, and added .env / .env.* ignores with an exception for .env.example. | The previous quality/environment runs 49077633712 and 49077633718 failed only on this new environment-hygiene assertion; all preceding tests passed. The fix passed both the full unit/surface suite and production build/startup asset check in run 49077854954. Commits 51e46e45 and ef95bfc0 contain the changes. |

| 2026-12-13 | Eldmere RPG | Confirmed the casket full-inventory reward-preservation regression passes both build and smoke jobs. The casket is consumed, guaranteed runes/coins and one random pool item are accounted for across inventory and bank, and the no-casket reward path remains blocked. | Run 49077778712 passed; the Android bundle rehearsal 49077778701 passed debug APK, throwaway-key release APK, R8 bridge verification and cleanup; no production key was available. |

| 2026-12-13 | Scrap Yard Simulator | Confirmed both v2.0 / versionCode 149 documentation-refresh pipelines passed: Android Kotlin compile + web validation, plus debug APK/unit tests. | Runs 49076949260 and 49076949233 passed. CI build artifacts remain disposable QA evidence only; production signing, real-device acceptance and Play Console release steps remain open. |

| 2026-12-13 | Eldmere RPG | Confirmed the updated Android release rehearsal passed after the loot/reward fixes: all web suites, debug APK, disposable-key release APK, R8 WebView bridge verification and keystore cleanup. | Run 49077778701 passed. The disposable release artifact is NOT FOR PLAY; production signing, physical-device acceptance and Play Console gates remain open. |

| 2026-12-13 | Sand & Steel | Confirmed the environment-hygiene fix passed the complete main environment gate: all unit/surface tests, TypeScript and production build/startup asset check. | Run 49077854954 passed. Physical-device gameplay/performance, production signing and Play Console acceptance remain separate release gates. |

| 2026-12-13 | Scrap Yard Simulator | Refreshed release checklist and physical-device acceptance to the latest actual main-branch rehearsal: v2.0 / versionCode 151, source `a5466fd6`. This corrects stale vc149 references because Android release workflow run #51 generated code 151 (run number + 100). | Standard CI 49076949260 and Android release rehearsal 49076949233 passed. Rehearsal artifact 16660990524 / debug APK 16660786793 / R8 mapping 16660472794 are disposable-key only / NOT FOR PLAY. |

| 2026-12-13 | Eldmere RPG | Updated RELEASE.md and DEVICE_TEST.md to the latest verified Android rehearsal, versionName 1.1.0 / versionCode 156 (workflow run #56 + 100), replacing stale vc149 references. | Test/smoke CI 49077778712 and Android bundle rehearsal 49077778701 passed. Rehearsal APK artifact 16660881522 and debug APK 16661185486 are disposable-key only / NOT FOR PLAY. Production signing, physical-device acceptance and Play Console remain open. |

| 2026-12-13 | ScrapRush | Refreshed Play readiness and device acceptance docs to the latest v1.3.7 / versionCode 24 rehearsal and confirmed the new formula harness is included in the successful Android build. | Standard CI 49077186435, workflow validation 49077197054 and release rehearsal 49077168898 passed. Artifact 16660354134 is ephemeral-key only / NOT FOR PLAY; manual production upload gate remains unrun. |

| 2026-12-13 | Scrap Yard Simulator | Confirmed main Android release rehearsal #55 produced v2.0 / versionCode 155 and passed web tests, debug APK/unit tests, minified disposable-key release APK, R8 JS bridge/Billing retention, signer verification and 16 KB alignment. Updated release and device checklists to vc155. Removed Play-doc-only path triggers from Android release workflow so checklist updates no longer consume a versionCode. | CI run 49078126300 and Android rehearsal 49078126283 passed. Rehearsal artifact 16661441466 / debug APK 16661356627 / R8 mapping 16661271765 are disposable-key only / NOT FOR PLAY. Production signing, owner Data Safety decisions and physical-device acceptance remain open. |

| 2026-12-15 | ScrapRush | Fixed a save-corruption edge case: `GameState.sanitize()` now rejects positive/negative infinity in `xpFrac` before reducing it to a fractional remainder, preventing `NaN` from poisoning future Gem Polisher XP accumulation. Added regressions for +Infinity, -Infinity and a valid 1.375→0.375 remainder. The test commit initially exposed incorrectly escaped newline fixtures; corrected the fixtures before the current validation run. | Existing Android gate 49646033502 passed. Expanded SavePerfHarness + full debug/release APK/AAB rehearsal run 49646352284 is in progress. The unrelated `freebuff` branch remains unmerged (7 ahead / 172 behind main). |

| 2026-12-15 | Eldmere RPG | Improved casket overflow feedback: when inventory is full, guaranteed runes/coins and the random reward are banked rather than lost, and the reward chat now explicitly lists banked overflow. Added a regression assertion that the player is told about banked rewards. | Prior full test/build + Playwright smoke run 49644746775 passed. Latest full build + Playwright smoke validation 49646480853 passed with the new overflow-feedback assertion; Android emulator release smoke run 49646480821 is still in progress. |

| 2026-12-15 | ScrapRush | Full v1.3.9 / vc26 Android rehearsal now passes after the fractional-XP corruption fix: the expanded SavePerfHarness validates +Infinity/-Infinity reset and a finite 1.375→0.375 remainder. Updated CHANGELOG and Play checklist to record the passing CI/rehearsal and the ephemeral-key artifact warning. | Run 49646352284 passed all harnesses, debug/release APK+AAB, disposable signer and 16 KB checks. Documentation refresh validations 49646976912/49646983874 are queued. Production signing, real device QA, store screenshots/feature-graphic export, privacy owner confirmation and Play Console gates remain. |

| 2026-12-15 | Scrap Yard Simulator | Revalidated the current v2.0 / vc155 main branch after the latest UI asset updates. Standard web CI and the full Android release rehearsal both passed; the rehearsal rebuilt web assets, ran Android unit tests, produced debug + minified release artifacts, checked R8 JS bridge/Billing retention, signer identity and 16 KB alignment. | Standard CI 49619373755 and Android rehearsal 49619373814 passed at `cd83e0c5`. All artifacts are disposable-key / NOT FOR PLAY. Physical-device acceptance, production signing, Data Safety owner decisions and Play Console/store gates remain. |

| 2026-12-15 | USA Commander | Confirmed Android release verification remains green after the latest checkpoint asset and license commits. | Run 49173361946 passed; CI artifact 16700817132 is ephemeral-key only / NOT FOR PLAY. Production signing, genuine device acceptance, final store assets and Console setup remain. |

| 2026-12-15 | Bloomline | Revalidated the current main branch after the store-asset documentation refresh. Unit tests, lint, debug APK and release AAB all passed. | Run 49080117284 passed; artifact 16662255355 is CI-only / NOT FOR PLAY. Remaining release blockers are unverified biome/valley image and launcher-art provenance, production signing, physical-device acceptance and Play Console declarations. |