# Master Game Release Board

**Maintainer:** mindoblivion  
**Last reviewed:** December 19, 2026  
**Purpose:** Single source of truth for engineering readiness, physical-device acceptance, and Google Play Console readiness across the active Android game repositories.


## Portfolio improvement squad — December 18, 2026

Eight parallel game-specific improvement briefs have been opened. These are scoped work packages, not claims that unimplemented features are complete. Each must be implemented on a branch, tested, and merged only after its acceptance criteria pass.

| Game | Squad mission | Tracking |
|---|---|---|
| Scrap Yard Simulator | Repeatable yard contracts, visible shift objectives and deterministic economy rewards | [Issue #119](https://github.com/mindoblivion/ScrapYard-Simulator/issues/119) |
| ScrapRush | Workshop milestone chain tied to existing run actions and saved progression | [Issue #7](https://github.com/mindoblivion/ScrapRush/issues/7) |
| Eldmere RPG | Complete mobile-landscape immersion and import the missing user-created sprite archive | [Issue #18](https://github.com/mindoblivion/eldmere-rpg/issues/18) |
| USA Commander | Three-mission linked operation with persistent consequences and debrief | [Issue #15](https://github.com/mindoblivion/USA-Commander/issues/15) |
| Sand & Steel | Rival-school escalation ladder and rematch career loop | [Issue #620](https://github.com/mindoblivion/Sand-and-Steel/issues/620) |
| Bloomline | Biome mastery goals that extend the existing campaign without bloating sessions | [Issue #4](https://github.com/mindoblivion/Bloomline/issues/4) |
| Hero's Trials | Recoverable, exactly-once run completion across partial persistence failures | [Issue #9](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/issues/9) |
| Frequency Z3R0 | Offline-ready vertical slice, progression regression tests and focused typecheck | [Issue #1](https://github.com/mindoblivion/Frequency-Z3R0/issues/1) |

**Execution rule:** preserve active branches and stacked PR dependencies; do not merge unvalidated Android changes. CI quota/capacity constraints are not a reason to claim a check passed. Physical-device acceptance, production signing, and Play Console tasks remain separate release gates. Keep procedural visuals, original 16-bit title/gameplay music, punchy effects and responsive particles as portfolio-wide quality standards.

## How to read this board

- **Engineering / CI** means source code, automated tests, Android packaging, release workflow, and repository documentation.
- **Physical device** means a real install on representative Android hardware, including lifecycle, performance, touch, save, and visual checks. CI does not satisfy this gate.
- **Play Console** means declarations, store listing/assets, products, test tracks, account eligibility, and production access. Repository files do not prove that Console tasks are complete.
- A project is **upload-ready** only when all three tracks are green and the production AAB is signed with the correct upload key.
- Status is evidence-based. Unknown means not verified, not assumed complete.

## Live release-preparation pass — December 16, 2026

This section records a fresh connected-GitHub review started after the prior audit. It supersedes older open-PR counts below where they conflict; historical work-log entries remain historical.

### Current pull-request triage

- **Scrap Yard Simulator:** PR [#117](https://github.com/mindoblivion/ScrapYard-Simulator/pull/117) merged as `194cd3e915340f13b54995c740dffb30bc02f407`; it protects IndexedDB A/B save rotation when localStorage markers are blocked or stale. PR [#118](https://github.com/mindoblivion/ScrapYard-Simulator/pull/118) merged as `e2d38beba0621d4024d867313bde4b3b962a2e47`; it hardens queued SFX and output-bus lifecycle across background/resume, preserves live audio when background muting is disabled, and uses a cross-runtime scheduler. Both web Vitest/production build and Android Kotlin compilation/JVM tests passed in CI run [49804469260](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49804469260). Old PR #116 was closed as superseded by #118. Source/CI regressions are closed; physical-device lifecycle/audio/save acceptance and production signing/Play gates remain.
- **ScrapRush:** PR [#5](https://github.com/mindoblivion/ScrapRush/pull/5) clamps corrupt/non-finite per-run storm time and adds NaN/Infinity regression cases; PR [#6](https://github.com/mindoblivion/ScrapRush/pull/6) persists an interrupted settings-slider drag and clears held furnace confirmation on Android pause. Both remain open. Repeated reruns terminate before any runner steps and provide no downloadable logs; this is not evidence of a source/test failure. Keep unmerged until Android unit/regression CI can execute.
- **USA Commander:** no open PRs. The duplicate cooldown PR #12 was closed because the active-gameplay cooldown guard and regression coverage are already on `main` via PR #13. Prior audio/lifecycle and hull fixes are merged. Physical-device acceptance and production release gates remain.
- **Bloomline:** PR [#1](https://github.com/mindoblivion/Bloomline/pull/1) wires original title/gameplay music and lifecycle-safe audio; stacked PR [#3](https://github.com/mindoblivion/Bloomline/pull/3) prevents default progress from overwriting saved progress before DataStore hydration. PR #3 now includes an explicit failed-load screen and Retry action, with a Robolectric test for read failure, blocked writes and successful retry. Both remain open and unvalidated; hosted workflow failures have no retrievable logs. PR #3 remains stacked on PR #1 and must not be merged independently.
- **Hero's Trials:** PR #1 remains a draft source-recovery/migration PR; PRs #4–#8 cover run completion, audio settings, lifecycle and save integrity. PR #8 head `36bf263efa7d180a129a3230ea8b245d60529cc5` now preserves a sole valid backup when a quota retry cannot proceed, with regression coverage. It still has a separate run-completion partial-commit issue: stats, history and profile are separate writes and need idempotent recovery before merge. Hosted reruns still fail before runner steps; no full source/build validation is available.
- **Eldmere RPG:** PR [#17](https://github.com/mindoblivion/eldmere-rpg/pull/17) remains a draft for the user-created sprite asset integration and immersive mobile-landscape HUD. Its latest head run [50014107295](https://github.com/mindoblivion/eldmere-rpg/actions/runs/50014107295) passed build, full test suite, browser smoke and performance jobs, but the sprite file-existence portion is explicitly skipped because the 138-WebP source archive is still absent from the repository and accessible Library search. Keep the PR draft until the original archive is imported and the asset check actually passes. Earlier returning-hero identity, background simulation/audio lifecycle and scheduled-SFX cancellation fixes remain merged. Physical-device and store/signing gates remain.
- **Sand & Steel:** no open PRs. Issues [#329](https://github.com/mindoblivion/Sand-and-Steel/issues/329) and [#575](https://github.com/mindoblivion/Sand-and-Steel/issues/575) remain open for representative Android device acceptance, low-end performance measurements, and Play policy/release evidence.

### Validation and merge policy

GitHub Actions is available for some workflows again: Scrap Yard Simulator PR #118 completed full web and Android CI successfully. However, reruns on ScrapRush, Bloomline and Hero's Trials still terminate before runner steps and their logs are unavailable. Do not interpret those runner-start failures as source/test failures, and do not merge those PRs without executable validation. Do not merge disposable-key APK/AAB artifacts or represent them as Play candidates. Production upload remains gated on the original upload key, certificate match, production-signed AAB, physical-device acceptance, store assets and complete Play Console declarations.

### Portfolio execution order

1. Scrap Yard Simulator — source save/audio regressions are merged and CI-green; complete physical-device acceptance, production signing, billing/Data Safety, and listing.
2. ScrapRush — obtain runnable CI for PR #5/#6, then finish signing, device acceptance and store assets.
3. Eldmere RPG — complete PR #17 asset import and mobile-landscape HUD review, supply the missing 138-WebP archive, then complete release/device gates and reconcile version metadata.
4. USA Commander — complete physical-device acceptance, production signing and store validation.
5. Sand & Steel — finish WebGL/device performance and full gameplay acceptance before signing.
6. Bloomline — resolve PR #1/#3 validation and the DataStore failure-path review, then artwork provenance, signing and device acceptance.
7. Hero's Trials — make run completion recoverable across partial writes, validate the recovered source, and finish standalone Android packaging before store preparation.
8. Frequency Z3R0 — complete a clean-clone build, localize Base44-hosted art/video/models, validate auth/save fallback and gameplay progression, add regression coverage, then choose Android packaging.

### Verification update — December 18, 2026

- **Sand & Steel:** privacy/backup contract PR #619 is merged. Both the post-merge Main quality gate and Environment gate passed, and the current main-branch Android bundle rehearsal and Environment gate also passed. The rehearsal is not a production-signed Play artifact.
- **USA Commander:** backup-policy regression PR #14 is merged. Its post-merge CI passed, and the current main-branch CI run passed.
- **ScrapRush:** PRs #5 and #6 remain open. Latest attempts [49745132100](https://github.com/mindoblivion/ScrapRush/actions/runs/49745132100) and [50012883286](https://github.com/mindoblivion/ScrapRush/actions/runs/50012883286) each ended in a failed job with zero steps, so the source was not executed. Keep the changes unmerged until executable validation is available.
- **Bloomline:** PRs #1 and #3 remain open and stacked. Latest attempts [49737675449](https://github.com/mindoblivion/Bloomline/actions/runs/49737675449) and [50122768047](https://github.com/mindoblivion/Bloomline/actions/runs/50122768047) each ended in a failed job with zero steps, so the source was not executed; the latest known main CI pass does not validate these PR heads.
- **Eldmere:** current main CI remains green. PR #17 is still blocked on the missing original 138-WebP artwork archive; do not treat a skipped asset check as a pass.
- **Scrap Yard Simulator:** corrected the README signing instructions to list all four secrets required by the release workflow: `KEYSTORE_BASE64`, `STORE_PASSWORD`, `KEY_PASSWORD`, and `UPLOAD_CERT_SHA256`. This is documentation-only and does not change the Android binary or release workflow.
- **Hero's Trials:** repository README confirms that `main` is still recovery documentation only; it does not contain the playable game source or Android wrapper. The original Base44 app (`Hero's Trails (wip) (Copy)`) was found and is still ready at version `718e375c387c2e686bc419cebdf565a03da638ba`; the GitHub recovery snapshot records older source version `017551c371b0e715a8a5d0429f3f9b4fd578d084`. The original app had nine unused-import lint errors; safe auto-fix cleanup removed those imports, and the original app now passes `npm run lint` and `npm run build` (23 non-blocking unused-variable warnings remain). A Base44 checkpoint was created. Reconcile the newer live source with the offline migration branch before calling the GitHub export definitive; PR #1 and follow-on fixes remain stacked across intermediate branches. No merge should be represented as release-ready until the standalone source and vertical slice are validated.

### Frequency Z3R0 — standalone source audit (December 18, 2026)

- Created dedicated source repository [Frequency-Z3R0](https://github.com/mindoblivion/Frequency-Z3R0); imported source excludes generated `buildtmp/` output. The Base44 app remains the live deployment and is not automatically synchronized with GitHub.
- Rechecked the Base44 sandbox from a clean dependency install: `npm ci --ignore-scripts`, `npm test` (music + save-version smoke tests), `npm run lint`, and `npm run build` all pass; npm audit reported zero vulnerabilities. npm emitted a deprecated `three-mesh-bvh@0.7.8` compatibility warning. The full `npm run typecheck` fails with a large existing JS/JSX and React Three Fiber diagnostic backlog; this is a separate engineering blocker, not a failed production bundle.
- Fixed a save-recovery defect: when a cloud write failed, a newer local recovery copy could be hidden by an older cloud record on next authenticated load. Snapshots now include `savedAt` and load selects the newest local/cloud copy; legacy snapshots remain compatible. Regression tests were added and the Base44 app checkpointed. The same four changed source/test/package files and audit documentation are now in the dedicated GitHub repository.
- Runtime asset audit found Base44-hosted title art, intro video, player GLB and Warden GLB (all currently return HTTP 200), plus a Google Fonts runtime import and a Wix image reference. They are not yet localized/versioned for offline Android packaging. The intro video and models add substantial payload and need optimization review.
- Frequency Z3R0 remains a web prototype, not an Android release candidate. Clean-clone GitHub CI, broader gameplay/save regression coverage, offline asset localization, Android packaging, physical-device acceptance, production signing and Play Console work remain open. Detailed findings are in `RELEASE_AUDIT.md` in the game repository.

The two merged regression fixes are now backed by green main-branch checks. Physical-device acceptance, production signing, and Play Console declarations remain separate gates. ScrapRush, Bloomline, and Hero's Trials remain blocked by unavailable runnable CI rather than proven source failures.

## Repository inventory scope

The linked GitHub account currently exposes eight game repositories in this release board: Scrap Yard Simulator, ScrapRush, USA Commander, Eldmere RPG, Sand & Steel, Bloomline, Hero's Trials, and Frequency Z3R0. Frequency Z3R0 is a newly imported Base44 web-game source repository; it is not yet an Android release candidate. The archived `123` repository is an AI Studio starter template, `Glb-files-for-military-vehicles` is an asset repository, and the privacy-policy repositories are support infrastructure, not standalone games. I did not find a repository named `Scrapyard Singularity` or `Scrap-N-Steel` in the accessible repository inventory/search; if that game lives under another owner or account, it is not included in this board yet.

**Live open issue/PR audit (Dec 17, 2026):** open code PRs include ScrapRush #5/#6, Eldmere #17, Bloomline #1/#3, and Hero's Trials #1/#4–#8. Scrap Yard Simulator #117/#118 are merged and #116 is closed as superseded. USA Commander #12 is closed as a duplicate of the already-merged cooldown implementation. Sand & Steel has no open PRs; Sand & Steel device/performance/Play gates remain in issues #329 and #575. Some reruns on ScrapRush, Bloomline and Hero's Trials still fail before runner steps and return no logs; do not interpret these as source/test failures. Scrap Yard Simulator PR #118 completed full web and Android CI successfully in run 49804469260.

## Priority order

| Priority | Game / repository | Current state | Engineering / CI | Physical device | Play Console |
|---:|---|---|---|---|---|
| 1 | [Scrap Yard Simulator](https://github.com/mindoblivion/ScrapYard-Simulator) | v2.0 / latest rehearsal versionCode 199; source regressions closed | 🟢 Save-rotation PR #117 and queued-audio PR #118 merged. Latest main CI [49805065477](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49805065477) and Android release rehearsal [49805065423](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49805065423) passed; rehearsal used a disposable key. Old PR #116 superseded/closed. | 🟠 Physical-device acceptance still required: save recovery, background/resume audio, forklift/machinery, long-session performance and representative second device. | 🟠 Production upload-key AAB, Yard Owner Pass billing test, Data Safety confirmation, genuine screenshots and closed-track validation remain. |
| 2 | [ScrapRush](https://github.com/mindoblivion/ScrapRush) | Release candidate v1.3.10 | 🟢 Latest known main CI #178 passed. Open PR #5 clamps corrupt storm duration; PR #6 saves interrupted Settings slider changes and clears held furnace confirmation on pause. Repeated reruns currently fail before runner steps and provide no logs; source failure is not established. | 🟠 Device acceptance checklist not completed. | 🟠 Production-key AAB, feature graphic, genuine screenshots, device acceptance and Play Console verification remain. |
| 4 | [USA Commander](https://github.com/mindoblivion/USA-Commander) | Implemented game; release prep | 🟢 No open PRs. Audio lifecycle #9, hull regeneration #10 and active-gameplay strike cooldown #13 are merged; #13 full web/native Android/offline/signing-consistency/16 KB checks passed. Duplicate PR #12 was closed because the same cooldown guard is already on main. | 🟠 Physical-device gameplay, lifecycle, save and performance acceptance remain. | 🟠 Production signing, genuine screenshots and Play Console declarations remain. |
| 3 | [Eldmere RPG](https://github.com/mindoblivion/eldmere-rpg) | Implemented RPG; sprite/HUD integration in progress | 🟠 Draft PR #17 adds user-created sprite assets and an immersive mobile-landscape HUD. The archive is still absent and the sprite check skips, so this integration is not complete. Earlier lifecycle/identity fixes are merged and validated. | 🟠 Device acceptance, long-session performance and save/lifecycle checks remain. | 🟠 Production signing, store assets and Play Console setup remain. |
| 5 | [Sand & Steel](https://github.com/mindoblivion/Sand-and-Steel) | Playable Colosseum vertical slice | 🟢 No open PRs. TypeScript/test/build/WebGL recovery fixes are merged and CI-validated, including PR #618. Remaining blockers are explicitly tracked in issues #329 and #575. | 🟠 Real-device full duel, save/lifecycle, creator/loading/input and low-end performance measurements remain mandatory. | 🟠 Production-signed AAB, verified privacy/policy declarations, genuine screenshots and Play Console/prelaunch report remain. |
| 6 | [Bloomline](https://github.com/mindoblivion/Bloomline) | 200-level native puzzle game; offline v1 preparation | 🟠 Open PR #1 wires the dedicated title/gameplay music engine and lifecycle; stacked PR #3 gates progression until DataStore hydration and now presents an explicit Retry path after read failure. The new Robolectric regression test has not run; hosted workflow logs are unavailable. PR #3 remains stacked on #1. | 🟠 Android music/SFX lifecycle, save hydration, pause/resume, accessibility and low-end performance acceptance remain. | 🟠 Artwork provenance, production signing, store assets and Console declarations remain. |
| 7 | [Hero's Trials: Horde Survivor](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor) | Source recovered; standalone migration not complete | 🟠 Draft recovery PR #1 and PRs #4–#8 remain open. PR #8 now protects a sole valid backup on corrupt-primary/quota failures, with regression tests; it still needs recoverable/idempotent run completion because stats, history and profile are separate writes. Latest hosted reruns fail before runner steps; standalone Android build validation remains unavailable. | ⚪ Not yet applicable; no accepted standalone Android build. | ⚪ Not yet applicable; no release candidate. |
| 8 | [Frequency Z3R0](https://github.com/mindoblivion/Frequency-Z3R0) | New source repository; substantial Base44 web-game prototype | 🟠 273 tracked project files imported; clean `npm ci` + music smoke + lint + production build pass in Base44 sandbox; `npm audit --audit-level=low` is clean (0 advisories); owner-scoped GameSave RLS verified; local save fallback survives Base44 auth outages; autosave detects position/survival changes, writes a local recovery copy before remote DB calls, and flushes on background/pagehide; original procedural title/exploration 16-bit music added with intro handoff and combat ducking; asset inventory, release checklist and manual quality workflow added. Generated `buildtmp/` artifacts excluded. Standalone clean-clone validation, backend decoupling, automated gameplay tests and Android wrapper are still open. | ⚪ Not yet applicable; no Android package or accepted device build. | ⚪ Not yet applicable; no Android release candidate or Play Console setup. |


## Cross-game audio, procedural VFX and performance pass — December 16, 2026

Across the seven main/recovery branches and active feature PRs, the shared quality requirements are procedural graphics/effects, punchy SFX with particle feedback, and distinct original 16-bit-style title and gameplay music. Music is mixed below SFX/combat effects. Bloomline's actual title/gameplay music wiring is in open PR #1, and Hero's Trials audio work remains on the recovery branch. These are source/PR findings, not completed device validation; speaker mix, frame pacing and lifecycle behavior still require physical-device acceptance.

- **ScrapRush:** procedural PCM title + five gameplay/boss loops; generated WAVs stream through LibGDX. Fixed a stale-cache issue: existing generated WAV files were previously reused forever after a music arrangement change. Versioned the private filenames with v2 suffixes so the new arrangements regenerate on existing installs. Fix commit [769c2629](https://github.com/mindoblivion/ScrapRush/commit/769c2629309a2bb2cd0bfd1e656fc966a063362b); Android CI queued at [49695038752](https://github.com/mindoblivion/ScrapRush/actions/runs/49695038752) at board update time. Latest prior VFX hardening CI [49690390894](https://github.com/mindoblivion/ScrapRush/actions/runs/49690390894) passed.
- **Scrap Yard Simulator:** title/gameplay procedural 16-bit themes; particle event queue now validates input before eviction, preserving valid queued effects when malformed events arrive. Commits 68e68920 and d66aab00; CI [49691405528](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49691405528) passed.
- **Sand & Steel:** procedural scene-specific 16-bit themes; pooled impact particles reject malformed/non-finite inputs and retain finite GPU buffers. Commit 3a14fcfd; environment gate [49691308632](https://github.com/mindoblivion/Sand-and-Steel/actions/runs/49691308632) and Android rehearsal [49691308596](https://github.com/mindoblivion/Sand-and-Steel/actions/runs/49691308596) passed.
- **Eldmere RPG:** original title/exploration/combat/boss themes; special-attack spark count adapts to video quality. Commit 9c6f5a54; CI [49690719015](https://github.com/mindoblivion/eldmere-rpg/actions/runs/49690719015) and Android bundle [49690718981](https://github.com/mindoblivion/eldmere-rpg/actions/runs/49690718981) passed.
- **USA Commander:** distinct title/tactical themes; transient explosions, debris and fire pools are bounded and disposed on expiry, eviction and teardown. Commit fdd37fef; CI [49690514084](https://github.com/mindoblivion/USA-Commander/actions/runs/49690514084) passed.
- **Bloomline:** synthesized title/gameplay motifs; bloom bursts capped at 48 and active particles at 128. Commit beab39f3; Android CI [49690158451](https://github.com/mindoblivion/Bloomline/actions/runs/49690158451) passed.
- **Hero's Trials:** original menu/battle/boss tracks exist on the recovery branch only; recovery CI [49678872600](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49678872600) passed. This is not a standalone release: Base44 migration and Android packaging remain blockers, so do not merge the recovery export wholesale.

The procedural graphics implementation details are tracked in [PROCEDURAL-GRAPHICS-ROADMAP.md](PROCEDURAL-GRAPHICS-ROADMAP.md). Do not mark any project upload-ready based on these CI results alone.



**Live CI refresh (Dec 16):** Scrap Yard Simulator particle-queue regression CI [49691405528](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49691405528) and Android rehearsal [49691405443](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49691405443) passed. Sand & Steel environment gate [49691308632](https://github.com/mindoblivion/Sand-and-Steel/actions/runs/49691308632) and Android rehearsal [49691308596](https://github.com/mindoblivion/Sand-and-Steel/actions/runs/49691308596) passed. Eldmere CI [49690719015](https://github.com/mindoblivion/eldmere-rpg/actions/runs/49690719015) and Android bundle [49690718981](https://github.com/mindoblivion/eldmere-rpg/actions/runs/49690718981) passed. USA Commander CI [49690514084](https://github.com/mindoblivion/USA-Commander/actions/runs/49690514084) passed. Bloomline Android CI [49690158451](https://github.com/mindoblivion/Bloomline/actions/runs/49690158451) passed. ScrapRush audio-cache fix [769c2629](https://github.com/mindoblivion/ScrapRush/commit/769c2629309a2bb2cd0bfd1e656fc966a063362b) passed Android CI [49695038752](https://github.com/mindoblivion/ScrapRush/actions/runs/49695038752): gameplay/save/accessibility/layout harnesses, debug APK, release rehearsal signature/alignment and native 16 KB checks. Rehearsal artifact [16951763577](https://github.com/mindoblivion/ScrapRush/actions/runs/49695038752/artifacts/16951763577) is explicitly NOT FOR PLAY. The follow-up changelog commit [0f4f1cd6](https://github.com/mindoblivion/ScrapRush/commit/0f4f1cd62a8242b2f59854c148bbd35ecb8e5ca8) records the evidence. All artifact outputs remain CI-only unless separately signed with the owner’s production upload key and validated on device.

## Historical work log and archived work queues

The detailed project checklists below are preserved as historical context from earlier audit passes. Their run IDs, version codes and checkbox states may be stale. **Use the current seven-row Priority order table above as the sole live status source.** Do not treat an older section below as current release evidence.

### Archived Priority 1 snapshot — Scrap Yard Simulator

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

| 2026-12-15 | Sand & Steel | Fixed a WebGL context leak in the diagnostic probe: after reading GPU capabilities, it now calls `WEBGL_lose_context` on the temporary context, including when capability reads throw. Added tests for WebGL2, WebGL1 fallback, unsupported hardware and exception cleanup. A second performance improvement prevents the error boundary from probing WebGL on every successful scene mount; it now collects diagnostics only after a real scene failure. | Environment gate 49647090077 passed typecheck, full unit/surface suite and production build after the cleanup tests were added. The no-probe-on-success optimization is being validated in runs 49647584777/49647584818; Android rehearsal 49647089904 is still running. Physical low-end profiling and full device acceptance remain owner/device gates. |

| 2026-12-15 | USA Commander | Hardened hull capacity calculation against non-finite and malformed armor levels; regression coverage added. QA issue #7 identifies 14 Kenney props with missing external colormap references. The reported patch is local-only; the texture is absent from main, so the visual defect remains open pending a correct committed asset and Android bundle verification. | Targeted run 49648456805 passed; expanded run 49649328903 pending. |
| 2026-12-15 | Bloomline | Custom Level Lab generator now substitutes safe defaults for non-finite speed and wild-seed rate inputs; tests cover NaN speed and infinite wild rate. | Android CI run 49648628042 pending. |
| 2026-12-15 | Bloomline | Found a second persisted-data corruption path in `ProgressRepository`: DataStore values were passed straight into gameplay state. Negative currencies/counters, invalid skill/power-up map values, out-of-range stars and NaN conveyor speed could create broken economy/progression or poison frame timing. Added `sanitizeSavedProgress()` at the load boundary and regression coverage for malformed scalar/map values. | Combined Android CI run 49649373465 is validating the save sanitizer, Level Lab finite-input guard, unit tests, lint and APK/AAB packaging. No release readiness claim until the run passes. |
| 2026-12-15 | USA Commander | `maxHullFor` now safely handles NaN, ±Infinity, undefined, null and string armor levels; the expanded regression suite is green. | Full web/native Android verification passed in run 49649328903. The independent Kenney colormap issue #7 remains open. |

| 2026-12-15 | Sand & Steel | Found and removed a duplicate WebGL diagnostic allocation: `WebGLHealthMonitor` called the pre-flight diagnostic function in its constructor, creating a second temporary GPU context despite the existing Canvas renderer already having a live context. It now inspects the active renderer context. Added tests for GPU metadata extraction without canvas creation and safe fallback when the live context cannot be inspected. | Environment gate 49649691148 and Android rehearsal 49649691114 are running; earlier lazy-diagnostic/context-release validations 49647090077 and 49647584818 passed. `WebGLReadyGuard` still performs its own preflight probe; the monitor's redundant second probe is removed. |
| 2026-12-15 | Cross-repository validation | Bloomline's persisted-progression sanitizer and custom-level finite-input fixes passed the complete Android unit/lint/debug/release gate [49649373465](https://github.com/mindoblivion/Bloomline/actions/runs/49649373465). Sand & Steel's active-renderer WebGL diagnostic fix passed the environment gate and Android rehearsal [49649691148](https://github.com/mindoblivion/Sand-and-Steel/actions/runs/49649691148) / [49649691114](https://github.com/mindoblivion/Sand-and-Steel/actions/runs/49649691114). USA Commander armor sanitization passed [49649328903](https://github.com/mindoblivion/USA-Commander/actions/runs/49649328903); the separate Kenney colormap branch is still under CI and has not been merged. |
| 2026-12-15 | USA Commander | The missing Kenney palette fix advanced from an untracked local report to open PR #8. The branch restores three per-kit CC0 palette images, rewrites 14 GLB texture URIs and includes integrity tests; the pinned importer/build verification passed. A follow-up push-race was resolved by moving the generated-asset commit into the branch and removing the one-off import workflow. | Import validation 49650460641 passed; PR-head CI 49650757043 is still running. PR is mergeable but deliberately not merged until checks complete. |
| 2026-12-15 | Eldmere RPG | Confirmed latest Android release bundle workflow and emulator launch smoke passed after the casket overflow-feedback changes. | Run 49649059971 passed; this is emulator/CI evidence, not physical-device acceptance or production signing. |

| 2026-12-15 | Release audit | USA Commander Kenney sidecar repair opened as PR #8 after the importer workflow passed; waiting for PR-head verification before merge. Sand & Steel WebGL probe now captures GPU strings before context release and guarantees cleanup on query exceptions; tests and Android rehearsal are running. Hero's Trials recovery PR remains unmerged because its branch has diverged from main. | USA Commander PR checks pending; Sand & Steel validation pending. Physical-device and Play Console gates remain owner/device actions. |
| 2026-12-15 | Eldmere RPG | Refreshed release rehearsal after the loot-overflow integrity fixes; full Android bundle and emulator launch passed at versionCode 205. | Run 49649059971 passed. Release artifact 16930698128 is disposable-key only / NOT FOR PLAY. |


| 2026-12-15 | USA Commander | Merged Kenney prop texture repair PR #8 after the importer gate and full Android/web release verification passed. All 14 affected GLB props now resolve their kit-specific palettes; release remains blocked by production signing, device acceptance and Play Console work. | PR #8 merged as `5575b9c8`; full verification run 49650757043 passed. |
| 2026-12-15 | Scrap Yard Simulator | Fixed an Android Billing race: a full owned-purchases query can start before checkout and return after the purchase callback. Previously that stale empty query could authoritatively revoke the newly granted Yard Owner Pass. Native billing now versions purchase callbacks, discards any older query result and re-queries current Play ownership. Added a unit regression for stale/current query generations. | Standard CI 49651076434 and Android release rehearsal 49651076369 are validating the fix; no new pass is claimed yet. |

| 2026-12-15 | Sand & Steel | WebGL probe fix passed typecheck, Biome, full unit/surface suite, collision/combat harnesses and production build in run 49650564280. Android rehearsal 49650564274 also passed; only rehearsal artifacts were produced, with production release signing correctly skipped. | Engineering gates green; low-end physical-device performance and device acceptance remain open. |
| 2026-12-15 | USA Commander | Merged PR #8 to main: restored missing Kenney City Roads, Car and Tower Defense colormap sidecars, rewrote all 14 GLB texture references, and added source/import integrity tests. The QA issue reporting 14 texture-load errors per boot is now closed. | Pre-merge importer/integrity/type-check/build run 49650460641 and PR CI 49650757043 passed. Post-merge main CI 49651098423 is running; physical-device verification remains outstanding. |

| 2026-12-15 | Scrap Yard Simulator | Hardened the Android save-import bridge with a strict 8 MiB input ceiling; oversized imports now fail through the existing safe import-failure callback rather than being fully buffered. Added Robolectric regression coverage. | Validation run 49651370207 (web + Android compile) and 49651370181 (web build) are in progress. Physical-device and Play Console gates remain separate. |
| 2026-12-15 | Scrap Yard Simulator | Added a bounded native save-import reader (8 MiB hard limit) so a malformed/oversized user-selected file cannot force unbounded memory allocation in the Android host. Added regression tests for a valid bounded JSON save and rejection above the limit. This lands alongside the Play Billing stale-query race guard. | Combined standard CI 49651370207 and Android release rehearsal 49651370181 are validating Kotlin compile, web checks, unit tests and APK/AAB build; earlier billing-only runs were superseded by this combined change. |
| 2026-12-15 | USA Commander | Merged Kenney texture sidecar repair PR #8; 14 props now reference their correct per-kit palettes, and issue #7 was closed. The hull armor non-finite/malformed input guard is also in main. | Importer + asset integrity tests, PR CI and post-merge main web/Android release verification passed. CI artifact 16932675725 uses an ephemeral key and is NOT FOR PLAY. |

| 2026-12-15 | USA Commander | Confirmed the Kenney colormap repair is present on main and post-merge CI passed after PR #8. The missing-texture QA issue remains closed. | Main CI 49651098423 passed; Android device acceptance and production signing remain separate release gates. |
| 2026-12-15 | Scrap Yard Simulator | Tightened Android Billing lifecycle handling: late purchase/product/restore/acknowledgement callbacks now return after teardown; `endConnection()` runs even when the Activity is destroyed during initial connection, avoiding a leaked BillingClient or duplicate disconnect. Also aligned the native save-import ceiling to 4,000,000 bytes, matching the WebView picker instead of the initial 8 MiB ceiling. | Combined standard CI 49652013099 and Android release rehearsal 49652013110 are validating the final combined state; web tests have passed, Android Kotlin compilation is still running. |
| 2026-12-15 | Cross-repository Play policy audit | Verified targetSdk 36 across Scrap Yard Simulator, ScrapRush, USA Commander, Eldmere RPG, Sand & Steel and Bloomline. This meets Google Play's API 36 requirement for new app and update submissions effective 31 August 2026. Hero's Trials remains a web/Base44 recovery project and has no Android targetSdk to validate until a native wrapper is built. | Native target API gate green across all six Android projects; production signing, physical-device acceptance and Play Console declarations remain separate owner/release gates. |

| 2026-12-15 | Supporting asset repository | Audited `Glb-files-for-military-vehicles`: its sole Tripo-generated jeep GLB has no license/source statement and is not shippable. Confirmed USA Commander already uses a separate original Blender-built jeep instead; the asset repo README now explicitly marks the Tripo file as non-shippable/unverified. | No game build impact; this closes the risk of accidentally reusing the unlicensed reference asset. |

| 2026-12-15 | Cross-repository upcoming Play requirements | Added a forward-looking gate for 15 February 2027: Google Play will enforce game memory thresholds (Anonymous RSS + Swap P90 by device RAM tier; bitmap memory ≤200 MB for user-perceived/background and ≤400 MB cached) and, for games with >50 MB DEX, at least 25% each of applicable obfuscation, optimization and shrinking metrics. This is not yet an immediate submission blocker, but must be profiled before enforcement; after publication, Android vitals provides the rolling 7-day P90. | Official policy reviewed; no Android Vitals production data exists yet. CI should record DEX size and R8 outputs; physical-device/Perfetto memory profiling remains planned. |

| 2026-12-15 | Bloomline | Measured the current release AAB's DEX payload at 43.31 MB, below Google Play's >50 MB game threshold but with limited headroom. Enabled R8 minification and resource shrinking for the release variant to reduce size and provide margin before the February 2027 DEX optimization enforcement. | Baseline AAB artifact 16931541535 measured 43,310,940 DEX bytes. R8-enabled Android build/test run 49654964532 is queued behind the previous CI run; do not treat it as validated until the AAB is rebuilt and remeasured. |

| 2026-12-15 | Cross-repository DEX baseline | Inspected available CI release packages: ScrapRush 0.53 MB DEX, Scrap Yard Simulator 1.53 MB, USA Commander 1.10 MB, Eldmere RPG 0.08 MB, Sand & Steel 10.42 MB, Bloomline 43.31 MB. All are below the 50 MB DEX threshold for games; Bloomline is closest and its R8 release trial is underway. | Measurements are from CI artifacts (APK/AAB as available), not final Play Console App Bundle Explorer metrics; recheck the exact production-signed AAB before submission. |

| 2026-12-15 | Sand & Steel | Latest WebGL performance change passed Android bundle rehearsal; production monitoring avoids synchronous GL error polling while retaining context-loss and frame-heartbeat monitoring. | Environment gate 49652242329 and Android rehearsal 49652242291 passed; artifact 16933480843 is rehearsal-only / DO NOT UPLOAD. |


## Evening verification refresh — December 15, 2026

- **Scrap Yard Simulator:** latest main CI [49655440094](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49655440094) passed both Android Kotlin/JVM and web validation jobs. The latest release rehearsal remains [49652712132](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49652712132); production-key signing and device acceptance remain owner gates.
- **ScrapRush:** mainline v1.3.9 / vc26 remains the release candidate. The new emulator workflow experiment [49657027434](https://github.com/mindoblivion/ScrapRush/actions/runs/49657027434) has a shell command-format defect, not a gameplay test failure; its 9-ahead / 178-behind branch is intentionally not merged.
- **Bloomline:** R8-enabled Android CI [49654964532](https://github.com/mindoblivion/Bloomline/actions/runs/49654964532) completed successfully. I inspected CI artifact [16934217628](https://github.com/mindoblivion/Bloomline/actions/runs/49654964532/artifacts/16934217628): AAB size 14,853,486 bytes; packaged `base/dex/classes.dex` 2,529,988 bytes (~2.41 MiB); native `.so` total 60,292 bytes. This is strong headroom versus a 50 MB DEX limit. The artifact is ephemeral-key CI output and **NOT FOR PLAY**. Resolve image/launcher-art provenance and production signing before submission.
- **Eldmere RPG:** Android bundle [49651929461](https://github.com/mindoblivion/eldmere-rpg/actions/runs/49651929461) and CI [49651929573](https://github.com/mindoblivion/eldmere-rpg/actions/runs/49651929573) passed after the emulator renderer workaround. Disposable-key output remains NOT FOR PLAY.
- **USA Commander:** merged asset repair remains green on main [49651098423](https://github.com/mindoblivion/USA-Commander/actions/runs/49651098423); production signing, physical acceptance, licensing/provenance and Play setup remain.
- **Sand & Steel:** environment gate [49652242329](https://github.com/mindoblivion/Sand-and-Steel/actions/runs/49652242329) and Android rehearsal [49652242291](https://github.com/mindoblivion/Sand-and-Steel/actions/runs/49652242291) passed. Low-end physical-device profiling and the remaining duel/save/lifecycle acceptance are still open.
- **Hero's Trials:** recovery branch remains unmerged; source decoupling from Base44, offline persistence, a complete playable run, Android packaging and release compliance are still required.


## December 15 late checkpoint — migration and artifact verification

- **Hero's Trials:** recovery PR #1 remains a draft and GitHub reports it non-mergeable/dirty. The successful recovery CI proves clean install, ESLint, local save/progression tests and Vite build only; it does not prove standalone operation. `RECOVERY-AND-MIGRATION.md` now records that evidence and the exact Base44/Stripe dependency audit. Preserve the original Base44 app; reconcile PR history before merging.
- **Bloomline:** post-R8 package inspected directly; DEX reduced from 43.31 MB baseline to 2,529,988 bytes (~2.41 MiB). This is ample DEX headroom; artwork provenance and production signing remain blockers.
- **Eldmere:** versionCode 206 emulator launch passed; this remains disposable-key CI evidence, not real-device acceptance or a Play-signed build.


## December 15 soundtrack integration verification

The cross-game soundtrack pass is now green in automated CI. These runs validate the committed source/build state; they do not replace listening tests on physical Android devices.

- **ScrapRush:** generated 16-bit PCM title theme and five stage/boss loops, OGG fallback, and music gain below gameplay SFX passed Android CI [49678802864](https://github.com/mindoblivion/ScrapRush/actions/runs/49678802864) (commit `a16ca8c`).
- **Scrap Yard Simulator:** title/yard procedural music scene switching and lower music-bus gain passed combined web/Android CI [49678347237](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49678347237) (commit `cb6fa1f`).
- **Sand & Steel:** distinct synthesized 16-bit title/city/training/arena/boss arrangements and capped music gain passed environment and Android rehearsal [49678632660](https://github.com/mindoblivion/Sand-and-Steel/actions/runs/49678632660) and [49678632730](https://github.com/mindoblivion/Sand-and-Steel/actions/runs/49678632730) (commit `5e508ec`). The production-signing job was correctly skipped.
- **Bloomline:** separate synthesized title/gameplay themes, lifecycle switching and lower music amplitude passed Android unit/lint/package CI [49678031039](https://github.com/mindoblivion/Bloomline/actions/runs/49678031039) (commit `ccc58ba`).
- **Eldmere RPG:** title/exploration/combat/boss procedural themes and music-volume cap passed web smoke/build CI [49677800188](https://github.com/mindoblivion/eldmere-rpg/actions/runs/49677800188) (commit `791871a`).
- **USA Commander:** separate title/tactical themes, first-gesture unlock and reduced music gain passed web/Android CI [49678219963](https://github.com/mindoblivion/USA-Commander/actions/runs/49678219963) (commit `f22ba2d`).
- **Hero's Trials:** menu/battle/boss pulse-wave themes, mute/volume handling and transition cleanup passed recovery-branch CI [49678872600](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49678872600) (commit `d7f0332`). This remains on the unmerged recovery branch and is not part of main.

**Remaining audio acceptance:** listen on representative Android phones; confirm title-to-game transitions, loop seams, music/SFX balance, mute/volume persistence, background/foreground lifecycle and no overlapping playback. No physical-device listening test has been performed remotely. Keep all rehearsal artifacts marked CI-only / NOT FOR PLAY until owner production signing and release gates are complete.


## ScrapRush v1.3.10 metadata repair — Dec 16, 2026

The v1.3.10 / versionCode 27 candidate had an initial CI metadata-guard failure because the privacy audit and store What's New heading still identified v1.3.9. Corrected the privacy audit, Data Safety basis, README version, changelog release heading, store What's New text, and aligned Play/device/signing/store documents. A direct preflight confirmed all 10 release-metadata checks match v1.3.10 / versionCode 27. Latest Android CI [49695745843](https://github.com/mindoblivion/ScrapRush/actions/runs/49695745843) is running against the final metadata commit; no build pass is claimed yet. Prior audio-cache code CI [49695038752](https://github.com/mindoblivion/ScrapRush/actions/runs/49695038752) passed. CI rehearsal outputs are NOT FOR PLAY; production-key signing and physical-device acceptance remain owner/device gates.


## ScrapRush v1.3.10 release-document consistency — Dec 16, 2026

Completed a second pass across the Play package after discovering that several files still described v1.3.9 as the active candidate. Updated the physical-device checklist, Play checklist, privacy audit, Data Safety basis, closed-test plan, signing custody, store package, and README to consistently identify v1.3.10 / versionCode 27. The device checklist no longer points at older v1.3.9 artifacts as if they were v1.3.10; it now requires exact artifacts from the successful current CI run before installation. Prior green run 49646352284 remains v1.3.9 baseline evidence only. Latest source head is `76097b956679`; its canonical CI run [49696109559](https://github.com/mindoblivion/ScrapRush/actions/runs/49696109559) is queued. Earlier candidate run [49695745843](https://github.com/mindoblivion/ScrapRush/actions/runs/49695745843) remains active on an earlier commit. Do not claim v1.3.10 CI is green until a run for the final head completes. Production-key AAB, physical-device acceptance, real screenshots and owner Play Console gates remain open.


## Dec 16, 2026 — continued release and offline-migration work

- **ScrapRush v1.3.10:** Android CI [49695745843](https://github.com/mindoblivion/ScrapRush/actions/runs/49695745843) passed for app source commit `d652505319b1`. Debug APK [16951793531](https://github.com/mindoblivion/ScrapRush/actions/runs/49695745843/artifacts/16951793531) is for disposable device QA; release rehearsal [16951219694](https://github.com/mindoblivion/ScrapRush/actions/runs/49695745843/artifacts/16951219694) is disposable-key and **NOT FOR PLAY**. The following changes to main were documentation-only; the current-head CI [49696327930](https://github.com/mindoblivion/ScrapRush/actions/runs/49696327930) was still building the release rehearsal at the latest poll. Production-key AAB, physical-device acceptance, genuine screenshots, and Play Console owner gates remain open.
- **Hero's Trials:** added an offline local-profile repository on the preserved `recovery/base44-source-export` branch, expanded the validated save schema for unlocked items and quest progress, migrated Shop purchases to local storage, and switched gameplay's startup progression read to that local profile. Run-end progression now persists local gold, run totals, best time, quest metrics, achievements, and unlocks before optional Base44 account/cloud work. Latest recovery CI [49696542452](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49696542452) was pending at the latest poll; do not mark these changes validated until it completes. Main remains documentation-only; do not merge the preservation PR wholesale.


## ScrapRush v1.3.10 current-head CI passed — Dec 16, 2026

Current main source head `0e4ded79b2eb` passed Android CI [49696327930](https://github.com/mindoblivion/ScrapRush/actions/runs/49696327930): gameplay/save/accessibility/localization/layout/release-metadata harnesses, debug APK, minified release APK+AAB rehearsal, disposable signer verification and 16 KB native alignment all passed. Debug APK artifact [16953706012](https://github.com/mindoblivion/ScrapRush/actions/runs/49696327930/artifacts/16953706012) is available for device QA; rehearsal artifact [16953886269](https://github.com/mindoblivion/ScrapRush/actions/runs/49696327930/artifacts/16953886269) is **NOT FOR PLAY**. Device and Play checklists now point to these exact artifacts. Production-key AAB, physical-device acceptance, eight genuine screenshots, original-key/listing confirmation, privacy-policy publisher confirmation, closed test and Play Console declarations remain open. Subsequent checklist-only commits are undergoing their own CI runs.


## Dec 16, 2026 — cross-game device acceptance refreshed

Updated the physical-device checklists so they point at the latest verified CI artifacts and explicitly cover the requested original soundtrack mix and procedural combat/gameplay effects:
- **Sand & Steel:** [Android rehearsal 49691308596](https://github.com/mindoblivion/Sand-and-Steel/actions/runs/49691308596), artifact [16950936177](https://github.com/mindoblivion/Sand-and-Steel/actions/runs/49691308596/artifacts/16950936177); added title/area/boss music, music-vs-SFX, particle readability and performance checks.
- **Eldmere RPG:** [Android bundle 49690718981](https://github.com/mindoblivion/eldmere-rpg/actions/runs/49690718981), rehearsal artifact [16951205260](https://github.com/mindoblivion/eldmere-rpg/actions/runs/49690718981/artifacts/16951205260); added title/exploration/combat/boss transition, SFX mix, reduced-motion and dense-particle checks.
- **USA Commander:** [Android CI 49690514084](https://github.com/mindoblivion/USA-Commander/actions/runs/49690514084), artifact [16951171235](https://github.com/mindoblivion/USA-Commander/actions/runs/49690514084/artifacts/16951171235); added title/tactical music, combat audio mix, explosion/debris bounds and cleanup checks.
- **Bloomline:** [Android CI 49690158451](https://github.com/mindoblivion/Bloomline/actions/runs/49690158451), artifact [16948824686](https://github.com/mindoblivion/Bloomline/actions/runs/49690158451/artifacts/16948824686); added title/gameplay music and bloom-particle/reduced-motion checks.
- **Scrap Yard Simulator:** [release rehearsal 49691405528](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49691405528), debug artifact [16949813844](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49691405528/artifacts/16949813844), rehearsal artifact [16950966468](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49691405528/artifacts/16950966468); corrected candidate to versionCode 193 and added title/yard music, machinery SFX, bounded particle queue and busy-shift checks.

All listed artifacts are disposable CI outputs, not production Play uploads. The device acceptance sections remain open until a human tests actual phones. Documentation-only CI validations for these updates were running at the time of this board entry.


## ScrapRush v1.3.10 validation refresh — Dec 16, 2026

The latest current app-source CI [49697671861](https://github.com/mindoblivion/ScrapRush/actions/runs/49697671861) passed all 21 workflow steps at `7695a6ccd101`: gameplay/save/accessibility/localization/layout harnesses, debug APK, minified release APK+AAB rehearsal, ephemeral signer verification, and 16 KB native-library alignment. Device QA artifact [16953618774](https://github.com/mindoblivion/ScrapRush/actions/runs/49697671861/artifacts/16953618774); release rehearsal artifact [16953818064](https://github.com/mindoblivion/ScrapRush/actions/runs/49697671861/artifacts/16953818064) remains disposable-key **NOT FOR PLAY**. Physical-device acceptance and production signing remain outstanding.


## Scrap Yard Simulator combined web/Android validation refresh — Dec 16, 2026

Latest CI [49697536458](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49697536458) passed both jobs: web privacy/listing checks, dependency security audit, Vitest and production build; Android Kotlin compilation and JVM unit tests. This is automated validation only; physical-device job walkthroughs, production signing, Play Console owner tasks and store-asset acceptance remain separate gates.


## Release board correction — Dec 16, 2026

Use this section as the latest status where earlier dated entries conflict:
- **ScrapRush v1.3.10:** current app-source CI [49697671861](https://github.com/mindoblivion/ScrapRush/actions/runs/49697671861) passed at `7695a6ccd101`; debug artifact [16953618774](https://github.com/mindoblivion/ScrapRush/actions/runs/49697671861/artifacts/16953618774) is for device QA, and disposable-key release rehearsal [16953818064](https://github.com/mindoblivion/ScrapRush/actions/runs/49697671861/artifacts/16953818064) is **NOT FOR PLAY**. Production signing and physical device acceptance remain open.
- **Scrap Yard Simulator:** combined web/Android CI [49697536458](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49697536458) completed successfully. Web listing/privacy checks, dependency audit, tests and production build passed; Android compilation and JVM unit tests passed. Physical device walkthroughs, production signing and Play Console owner tasks remain open.
- **Hero's Trials:** the recovery branch has progressed to an offline-first standalone surface: local guest profile, shop, gameplay progression, run history, statistics, quests and local personal records; online Lobby/Co-op is deferred. Base44 SDK/Vite plugin and unused Stripe packages were removed from the recovered package. Latest recovery CI [49698420689](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49698420689) is pending after a test-fixture correction; it is **not yet green**. Main remains untouched by the recovery source export, PR #1 remains unmerged, and Android packaging/device acceptance have not begun.
- **Sand & Steel, Eldmere RPG, USA Commander and Bloomline:** latest main-branch CI runs [Sand & Steel 49697476656](https://github.com/mindoblivion/Sand-and-Steel/actions/runs/49697476656), [Eldmere 49697481387](https://github.com/mindoblivion/eldmere-rpg/actions/runs/49697481387), [USA Commander 49697486397](https://github.com/mindoblivion/USA-Commander/actions/runs/49697486397) and [Bloomline 49697491728](https://github.com/mindoblivion/Bloomline/actions/runs/49697491728) all completed successfully. These are automated checks, not physical-device acceptance or production signing.


## Hero's Trials continued recovery work — Dec 16, 2026

- Procedural map generation now applies its seed to terrain hill placement and uses a deterministic Fisher–Yates shop inventory shuffle. Seeded random samples are normalized to remain strictly below 1, preventing invalid shuffle indices. Commits `fca14b5103ff` and `56d780bbaa11`.
- Pass-and-play progression now records every participant's run before moving to the next player, and reads the active participant's collected inventory/character rather than always using player zero. Commit `0c58cd95ae32`.
- The first seed-variation test correctly caught that hills were seed-independent. The code was corrected; latest recovery workflow [49699489534](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49699489534) is still in progress and [49699621948](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49699621948) is queued for the subsequent pass-and-play commit. No new green result is claimed yet.
- These changes remain on `recovery/base44-source-export`; no source merge, Android package or physical-device acceptance has occurred.


## Hero's Trials CI result correction — Dec 16, 2026

Recovery branch validation [49699621948](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49699621948) completed successfully at `0c58cd95ae3222a2df12ce22f25e8e98934eedef`. All workflow steps passed: dependency install, ESLint, local save/progression tests (including seeded map determinism and variation, reset/backup recovery and progression coverage), and production Vite build. This is a recovered web-source validation only; no Android packaging, full playthrough, physical-device acceptance, production signing or Play Console approval is implied. The source branch remains `recovery/base44-source-export` and has not been merged to main.


## Hero's Trials quest claims and procedural CI — Dec 16, 2026

- Recovery source [49700040305](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49700040305) passed all steps at `ec1605537dcf`: dependency installation, ESLint, local save/progression tests and production Vite build.
- Added one-time gold reward claims for completed General, Weapon, Tome and Challenge quests, duplicate-claim protection, and persistence for title/character unlock data. Other legacy perk/cosmetic reward labels are stored but their actual in-game effects remain open.
- Also included the deterministic seeded map variation/shuffle fix and pass-and-play progression persistence fix from the prior passing source run [49699621948](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49699621948).
- Hero's Trials remains unmerged on `recovery/base44-source-export`; the successful checks cover the web source only. Android packaging, complete gameplay validation, physical device acceptance, production signing and Play Console work remain outstanding.


## Scrap Yard Simulator audio lifecycle validation — Dec 16, 2026

- Added a foreground/background guard to the procedural audio engine so delayed SFX callbacks are discarded while the Android host is paused; music and ambient bus levels remain separately mixed below SFX. Added pure lifecycle/gain tests.
- Web build and Vitest passed in [49700359344](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49700359344); Android Kotlin compilation and JVM unit tests also passed in that run.
- Release rehearsal [49700359417](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49700359417) passed debug APK build, throwaway-key release verification, AAB signature checks, 16 KB alignment and R8 JS bridge/Play Billing retention. Debug artifact [16955730141](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49700359417/artifacts/16955730141); release rehearsal artifact [16955257739](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49700359417/artifacts/16955257739) is **NOT FOR PLAY**. No production upload key was supplied, so no production-signed AAB was produced.
- Physical-device acceptance, production signing and Play Console owner tasks remain outstanding.


## Hero's Trials quest perk/cosmetic validation — Dec 16, 2026

Recovery source [49701200637](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49701200637) passed all steps at `e63305415f04`: dependency installation, ESLint, local save/progression/map/perk/cosmetic tests and production Vite build. Quest claims now grant functional Iron Skin, Lucky Start, Gold Magnet and Speed Demon permanent perks, plus procedural Crimson Trail and Golden Aura cosmetics. GameCanvas now waits for local-profile hydration before its first frame, so permanent upgrades apply from the first run. Quest-only perks are hidden from the paid shop.

Hero's Trials remains a web-source recovery branch, unmerged to main. The next major gate is Android packaging; a full gameplay playthrough, physical-device acceptance, production signing and Play Console approval are still outstanding. Earned title display in the profile UI remains a polish task.


## Scrap Yard Simulator audio hardening follow-up — Dec 16, 2026

- Added finite-value validation to the music/SFX slider gain conversion. Corrupted `NaN`/infinite settings now resolve to silence rather than propagating invalid Web Audio gain values.
- Latest CI [49701244980](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49701244980) passed web Vitest/build, Android Kotlin compilation and JVM unit tests.
- Release rehearsal [49701244951](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49701244951) passed debug APK/unit tests, disposable-key release verification, AAB signature and 16 KB checks, R8 bridge/Billing retention. Debug artifact [16955815711](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49701244951/artifacts/16955815711); release rehearsal [16955960444](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49701244951/artifacts/16955960444) is **NOT FOR PLAY**. Production upload key was not configured; no production-signed AAB was created.
- Physical-device audio/lifecycle acceptance, production signing and Play Console owner tasks remain open.

## Hero's Trials seeded-world and profile polish follow-up — Dec 16, 2026

- A failing different-seed regression test exposed that the previous LCG implementation did not reliably vary terrain coordinates. Replaced it with an unsigned `Math.imul` 32-bit generator and widened deterministic hill variation. Commit `b0aa09db2a9e8f9e55ed2eff156efa804fb6bdcc`.
- Added an Earned Titles section to the offline local Profile screen, reading the persisted quest-title collection and filtering invalid/duplicate labels. Commit `6bba9f02645b41f07a6c4917a54b9d21e6c14dff`.
- Prior Android rehearsal [49702205891](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49702205891) passed web build, Capacitor sync, Android debug APK and release AAB rehearsal with disposable signing. It predates the latest seed/profile commits and is **NOT FOR PLAY**.
- Latest source validation [49718130249](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49718130249) and Android rehearsal [49718130228](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49718130228) are pending for the latest profile commit. Do not treat the latest changes as validated until both finish.
- Hero's Trials remains isolated on `recovery/base44-source-export`; no merge to main. Full gameplay playthrough, physical-device acceptance, production signing and Play Console approval remain open.

### Hero's Trials validation refresh — Dec 16, 2026

- Recovered-source workflow [49718130249](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49718130249) passed on latest code commit `6bba9f02645b41f07a6c4917a54b9d21e6c14dff`: dependency install, ESLint, all save/progression/map-generation tests, and Vite production build.
- Android rehearsal [49718130228](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49718130228) has completed web tests/build, Capacitor sync, JDK/SDK setup and is still running Gradle debug APK/AAB build. No final Android pass claimed yet.
- Recovery branch remains isolated. Legacy unreachable Base44 auth pages/helper modules still exist as exported dead source and need cleanup or deliberate migration; full gameplay/device acceptance, production signing and Play Console tasks remain open.


## Hero's Trials migration update — December 16, 2026

- Recovery branch `recovery/base44-source-export`: removed seven unreachable legacy Base44 auth files (login/register/password reset/OAuth/MFA helpers). Active `App.jsx` routes are offline game screens only; recursive path scan no longer finds auth/login/password/Base44-client filenames.
- Android rehearsal [49718130228](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49718130228) **passed** on the immediately preceding gameplay commit. Artifact `hero-trials-android-rehearsal-NOT-FOR-PLAY` (ID `16962946676`) contains debug APK/release AAB rehearsal outputs signed with a disposable key; explicitly not for Play.
- Source workflows triggered by sequential file deletions were cancelled before completion. Final cleanup commit's source CI still needs a clean pass. Recovery docs updated in commit `e693b690`. PR #1 remains unmerged; remaining Base44 API/entity scan, gameplay E2E and physical-device acceptance are release gates.


## Hero's Trials offline data hardening — Dec 16, 2026

- On isolated recovery branch `recovery/base44-source-export`, audited the active Game/Profile/Shop/Quests/Leaderboard pages plus game engine, save and audio modules; the reviewed modules contain no Base44 entity/SDK/email calls. Active routes are offline-only.
- Local run-history reads now normalize malformed legacy records before UI use and retain only safe primitive fields; regression test covers invalid scores, kills, wave values, item entries and non-record rows. Code commits `ca727e1` and `7129460`; recovery docs commit `6b24370`.
- Source CI run [49718920080](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49718920080) is pending for the tested code commit; Android rehearsal [49718920100](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49718920100) is in progress. Earlier Android rehearsal [49718130228](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49718130228) passed on the prior profile-title commit; its artifact is NOT FOR PLAY. No merge to main.


## Hero's Trials run-history CI and migration audit refresh — Dec 16, 2026

- Recovery source CI [49718920080](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49718920080) **passed** for code/test commit `71294605e249579da0b38edc433c5fad630001c7`: dependency install, ESLint, local save/progression/map/run-history tests and Vite production build.
- Android rehearsal [49718920100](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49718920100) **passed** for the same SHA. Artifact [16961764699](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49718920100/artifacts/16961764699) is named `hero-trials-android-rehearsal-NOT-FOR-PLAY`; disposable-key rehearsal only, not a Play upload.
- Additional active-route audit covered GameCanvas/HUD/RunSummary/overlays, CharacterSelect, MapSelect, Leaderboard, Profile, Statistics, Settings, MainMenu, map/voxel/iso renderers and audio engine. No Base44 SDK/entity/email calls were found in those reviewed modules. `Mfa.jsx` remains an unmounted orphan file; the active App route tree does not expose it. This is a scoped source audit, not a claim that every file in the export is clean.
- Full browser/gameplay E2E, Android physical-device acceptance, production signing and Play Console review remain open. Recovery branch remains unmerged; PR #1 is not ready for merge.


## Hero's Trials orphan cleanup and procedural determinism follow-up — Dec 16, 2026

- Removed the final unmounted legacy MFA screen, which imported auth modules already removed from the recovery branch: commit `93af11ce6228559a78cd250fceece9993ade844a`.
- Removed the unused `makeGroundTexture` helper from the procedural voxel renderer. It was never called and was the remaining source of unseeded `Math.random()` in that renderer; active terrain/vegetation generation now consumes the seeded map path. Commit `04e4fa9d37048e59ef62b05bb10bac5b75424ff9`.
- Post-cleanup source CI [49720979718](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49720979718) and Android rehearsal [49720979714](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49720979714) are running for the latest code SHA. Prior exact-code validation [49718920080](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49718920080) and [49718920100](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49718920100) passed before these two cleanups.
- Hero's Trials remains unmerged. The current rehearsal artifact is not for Play; full gameplay E2E, physical-device acceptance, production signing and Play Console review remain open.


## Hero's Trials offline gameplay integration coverage — Dec 16, 2026

- The orphaned MFA removal and seeded voxel-renderer cleanup at SHA `04e4fa9d37048e59ef62b05bb10bac5b75424ff9` passed recovered-source CI [49720979718](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49720979718): dependency installation, lint, local persistence/progression/map tests and production Vite build.
- Added `scripts/offlineGameplayIntegration.test.js` to exercise a complete offline progression chain: record run stats/history, apply run rewards, claim a permanent quest perk, buy a character, simulate a fresh WebView session over retained storage, and verify duplicate claims/purchases do not double-spend or double-reward. Commit `8c004a3c10c7a3c08e5b183a47cb88e1a8cf5265`.
- New source CI [49721181843](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49721181843) and Android rehearsal [49721181829](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49721181829) are pending/queued for the integration test commit. Previous Android rehearsal [49720979714](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49720979714) is still compiling the earlier cleanup SHA.
- Recovery branch remains unmerged; full interactive gameplay E2E and physical-device acceptance are still outstanding. All Android rehearsal artifacts remain NOT FOR PLAY.


## Hero's Trials offline progression integration-test correction — Dec 16, 2026

- The initial integration test on `b0184478` correctly surfaced a test-model issue: the actual Game.jsx completion handler writes best-run time in a separate local-profile update after `recordRunStats()`. Corrected the test to mirror this two-stage flow in commit `1647a8c263ff5493b4b36bd7143433cf3c1f777b`.
- The preceding test run [49721335926](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49721335926) had 27/28 tests pass; the one failure was the incorrect assertion that best_time had already been updated by recordRunStats.
- Corrected-code source CI [49721518456](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49721518456) and Android rehearsal [49721518455](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49721518455) failed at job startup with no recorded steps/logs, including after reruns. They do not provide code validation. Await a fresh successful workflow run before marking the test or Android build green.
- Hero's Trials remains on its isolated recovery branch; PR #1 remains unmerged. Physical-device playthrough, production signing and Play Console work remain outstanding.


## Hero's Trials CI startup recheck — Dec 16, 2026

- Corrected the offline gameplay integration test to match the production two-stage run completion path: `recordRunStats()` persists lifetime counters/statistics, then `Game.jsx` separately updates profile `best_time`. Test commit `1647a8c263ff5493b4b36bd7143433cf3c1f777b`; clarification commit `f3cdf5a923e3b5e96a5eb86707a973edda56d52d`.
- Fresh source CI [49721721853](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49721721853) and Android rehearsal [49721721789](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49721721789) both terminated at job startup with zero steps and no downloadable logs. The same occurred after rerunning [49721518456](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49721518456) and [49721518455](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49721518455). This appears to be a GitHub Actions runner/workflow startup issue; it is not a verified code pass and not a test-level diagnostic.
- The last completed source pass remains [49720979718](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49720979718) on the pre-integration-test cleanup SHA. Do not claim the new integration test or latest Android build passed until a run actually executes steps and completes.
- All six other main-branch game repositories retain their latest green CI checks. Hero's Trials recovery remains isolated and unmerged.


## Hero's Trials CI workflow maintenance — Dec 16, 2026

- Updated recovery-source and Android rehearsal workflows to stable v4 action majors; corrected the Android JDK step label to JDK 21 (the actual configured version). Commits: `17314cb1`, `d7d52700`.
- The change did not clear the infrastructure-level failure: source [49721909288](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49721909288) and Android [49721913818](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49721913818) failed before any steps were recorded and have no downloadable logs. Root cause remains unconfirmed; latest integration test remains unverified.


## Hero's Trials procedural world geometry repair — Dec 16, 2026

- Found and fixed a major map-generation omission on the isolated recovery branch: `generateMap()` previously returned empty wall/river arrays despite defined generators. It now populates border, fortress and structure collision geometry and passes non-solid river segments through the collection consumed by the Three.js renderer. Seeded hills and shop inventory remain deterministic.
- Regression coverage added for generated wall presence, fortress walls, river rendering data and traversability. Commits: `9ac4b8d7` (map), `c7e37355` (tests).
- Source run [49722235129](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49722235129) and Android rehearsal [49722235213](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49722235213) failed before any job steps/logs, even after retry. CI runner startup remains a blocker; this code is not CI-verified. All six other main-branch game repositories' latest recorded checks remain green.


## Live audit refresh — December 16, 2026 (continued)

This addendum records the latest live repository checks after the earlier board snapshot. It does not override physical-device or Play Console acceptance gates.

- **USA Commander:** main commit `c143c22cda3b518bc524e00e6bbd4f6ed5740949`; latest CI [49697486397](https://github.com/mindoblivion/USA-Commander/actions/runs/49697486397) passed. Recent VFX lifetime/performance fixes are present. Gameplay systems include selectable theaters, five commander directives, vehicle/strike unlocks, upgrades, intel and blueprints. Physical-device acceptance is still explicitly uncompleted in `DEVICE-ACCEPTANCE.md`; production signing, genuine screenshots and Console setup remain. Do not treat the CI ephemeral-signed AAB as uploadable.
- **Eldmere RPG:** main commit `7a4cd5bf8c5c671071bcd7307e527fa420a2782b`; latest CI [49697481387](https://github.com/mindoblivion/eldmere-rpg/actions/runs/49697481387) passed. The README declares 16 regions, 292 items, 21 skills plus 3 oath skills and 8 story quests, with a release test guarding those content counts. Recent combat particle quality scaling is on main. Physical-device, production signing and store assets/Console remain release gates.
- **Bloomline:** main commit `33b017b3f1972489c65d0638b07854d79ba977da`; latest Android CI [49697491728](https://github.com/mindoblivion/Bloomline/actions/runs/49697491728) passed. README declares 200 campaign levels across nine biomes, daily challenge and Zen endless modes, power-ups, skill tree, mastery/cosmetics and accessibility controls. The remaining artwork provenance issue is explicitly open, alongside production signing, final store assets, device acceptance and Console declarations.
- **Hero's Trials:** recovery branch `recovery/base44-source-export` contains the recovered 128-file Base44 source and the offline single-player migration work; PR [#1](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/pull/1) remains open and must not be merged wholesale. The latest Android rehearsal [49722235213](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/49722235213) failed before any job steps ran (runner ID 0; no steps reported), so it does not identify a source compilation or gameplay regression. Treat it as an Actions/runner availability blocker and validate the latest recovery head when Actions capacity is available. Remaining gates include clean source CI on the latest head, a complete playable run and progression test, asset/audio provenance, standalone Android acceptance and production release work.
- **ScrapRush:** latest inspected main release evidence remains v1.3.10 with successful Android validation [178](https://github.com/mindoblivion/ScrapRush/actions/runs/49698046547); its CI release artifact is rehearsal-signed only / NOT FOR PLAY. Production upload-key AAB, device acceptance, genuine screenshots and final listing/policy checks remain.
- **Scrap Yard Simulator:** latest inspected Android release rehearsal [97](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49701244951) passed at v2.0 / versionCode 197. The release rehearsal is disposable-key signed / NOT FOR PLAY. Production signing, physical-device acceptance, Yard Owner Pass billing verification, screenshots and closed testing remain.

**Cross-project gameplay completeness rule:** a successful build or content-count test is not a full-game verdict. Each game must demonstrate its genre's complete player loop, progression, failure/victory or ending state, meaningful replay, onboarding, save/lifecycle behavior and device-ready controls before it can be marked release-ready. For Hero's Trials in particular, keep the original Base44 project as fallback until the recovered offline branch passes a complete run from title through death/victory, results, rewards and restart.


### Follow-up code audit — December 16, 2026

- **Hero's Trials:** audio settings hardening is proposed in [PR #2](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/pull/2) on `fix/audio-settings-sanitize`. It clamps stored SFX/music levels to 0–1, restores defaults for malformed storage, preserves valid values on partial updates and adds six regression tests, including malformed JSON load recovery and normalized persistence. Not merged; hosted validation is unavailable while monthly Actions usage is exhausted.
- **Sand & Steel:** music-volume hardening is proposed in [PR #613](https://github.com/mindoblivion/Sand-and-Steel/pull/613) on `fix/music-volume-finite`. It prevents non-finite values such as NaN from contaminating the Web Audio gain node and tests non-finite inputs plus finite boundary clamping. Not merged; hosted validation is unavailable while monthly Actions usage is exhausted.
- These are narrow defensive fixes, not substitutes for gameplay or device acceptance. Keep both PRs open until the relevant local test suites, typechecks and production builds pass; do not merge unvalidated changes merely to clear the queue.

- **Hero's Trials lifecycle:** proposed in [PR #3](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/pull/3) on `fix/game-lifecycle-auto-pause`. It pauses active play and stops music when the WebView backgrounds, clears held inputs, and resumes only a lifecycle-paused run after foreground return. Three Node lifecycle tests were added, but no local or hosted validation has been run; keep the PR open until tests, lint and build pass, then verify background/foreground behavior on Android hardware.
- **Board maintenance:** documentation-only PR [#67](https://github.com/mindoblivion/ScrapYard-Simulator/pull/67) was squash-merged as `1b5446e70c3fdc134de49fa4dc180cd76d8b262b`. It records the two earlier audio-hardening PRs; neither code PR is merged.

- **Hero's Trials run-completion idempotency:** proposed in [PR #4](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/pull/4) on `fix/run-completion-idempotency`. The actual `Game.jsx` terminal callback now claims a stable game-instance/player key before persisting run stats, gold, quests, achievements, unlocks and run history, preventing duplicate terminal events from paying out twice. Pass-and-play players and subsequent game instances use independent keys. Three Node regression tests cover duplicate callbacks, player/session separation and invalid keys. PR is open and unvalidated; Actions is not being run while the monthly allowance is exhausted. Require `npm test`, lint, production build and a real pass-and-play/restart acceptance check before merge.
- **Hero's Trials real run-completion integration:** proposed in [PR #5](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/pull/5), stacked on [PR #4](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/pull/4). The previous UI-owned completion pipeline is extracted into `completeLocalRun`, which is now called by the actual `Game.jsx` terminal handler. Five Node integration tests invoke that production service and cover death/victory rewards, lifetime stats, quest metrics, item/weapon/tome/legendary tracking, selected pass-and-play player data, run history and fresh reads after simulated reload. The PR is unvalidated: this environment could not resolve GitHub to materialize a checkout, and Actions remains paused due the exhausted monthly allowance. Require `npm test`, lint, typecheck, build and Android pass-and-play/restart acceptance before merge.
- **Bloomline music wiring:** proposed in [PR #1](https://github.com/mindoblivion/Bloomline/pull/1). A source audit found that the dedicated 16-bit static-PCM `ChiptuneMusicEngine` existed but was never called; the SoundEngine's alternate music loop was also unused. The PR wires title and gameplay arrangements into the ViewModel, respects the saved sound toggle, stops audio on pause/background/failure/level completion, resumes only on deliberate or lifecycle-owned gameplay resume, and returns to title music on menu navigation. Device acceptance was updated. No local Android build/device test or hosted CI has run; do not merge until Kotlin compile, tests, Android builds and physical audio/lifecycle checks pass.
- **Cross-game audio/VFX audit (Dec 16):** checked title/gameplay music routing, procedural SFX and bounded particle/effect systems across ScrapRush, Scrap Yard Simulator, USA Commander, Eldmere, Bloomline, Sand & Steel and Hero's Trials. Existing title/gameplay routing and effect systems were present in the six projects other than Bloomline; Bloomline's dedicated 16-bit PCM engine was unused, so [Bloomline PR #1](https://github.com/mindoblivion/Bloomline/pull/1) now wires it to title, gameplay, pause, failure, app lifecycle and menu transitions. The PR is open and unvalidated while Actions usage is exhausted; it also persists Bloomline progress on Android background only after initial save hydration, and gates title music on saved mute preferences plus host foreground state. The remaining cross-project audio/device acceptance checks remain physical-device gates, not claimed as passed.
- **Sand & Steel WebGL context recovery:** proposed in [PR #614](https://github.com/mindoblivion/Sand-and-Steel/pull/614). The existing health monitor attempted automatic restoration, but the guard unmounted the Canvas immediately on `lost`, removing the restoration listener before it could report `healthy`. The guard now keeps the Canvas mounted during `lost`/`recovering`, shows fallback only on terminal failure, and clears stale failure state on manual retry. Seven Bun tests cover recoverable/terminal routing, successful restoration, recovery timeout and timer cleanup. The monitor now fails safely if a context never returns after the restore request. PR is open and unvalidated; require Bun tests, TypeScript, production build and physical-device context-loss acceptance before merge.

### Follow-up source review — December 16, 2026 (continued)

- **Hero's Trials lifecycle audio:** review of [PR #3](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/pull/3) found a gap for deliberately paused states (level-up/shop/pause): the lifecycle handler correctly avoided auto-resuming them, but consequently did not invoke its suspend callback and could leave music playing while the app backgrounded. Added a deduplicated background-only callback that stops music without taking ownership of the pause or resuming it later, plus a fourth Node lifecycle regression test. Latest branch head: `f6a7aeff4bb1959f9369e0f0c4f2f966add998f6`. Open and unvalidated.
- **Hero's Trials replay progression:** review of [PR #5](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/pull/5) found that solo `Play Again` reused the same game/player completion key. The duplicate guard therefore rejected the next run's result, preventing replay progression from being saved. The parent now increments the keyed GameCanvas instance on replay, producing a fresh completion key; a new integration test verifies duplicate callbacks are suppressed while a later replay records a second run. Latest branch head: `47b9054631926158304f59a936bb76783c9ae488`. Open and unvalidated.
- **Bloomline lifecycle initialization:** [PR #1](https://github.com/mindoblivion/Bloomline/pull/1) received additional ordering and idempotency hardening. Host state starts as background until Activity `onStart`, lifecycle flags are initialized before async progress hydration, and duplicate background notifications preserve a lifecycle-owned pause. Latest branch head: `0528f58a71e99d4147f2a817c703293e845cb88`. Open and unvalidated.
- These fixes have source-level review and regression tests, but no local test/build or hosted CI result. Keep all code PRs unmerged until tests, lint/typecheck/build and device acceptance pass. Monthly GitHub Actions usage remains exhausted.

- **USA Commander background audio:** continued cross-project lifecycle review found that the 16-bit music scheduler and commander speech had no explicit visibility/page lifecycle handling. [PR #9](https://github.com/mindoblivion/USA-Commander/pull/9) adds a testable lifecycle adapter: stop the music timer, cancel speech and suspend Web Audio on background; resume the selected theme only if music remains enabled/requested, respecting a manual stop. Three Node regression tests cover duplicate background events, cancellation, hidden startup and listener cleanup. PR is open and unvalidated; require npm tests, TypeScript, web/Android builds and physical-device background/resume checks.

- **USA Commander audio lifecycle test update:** [PR #9](https://github.com/mindoblivion/USA-Commander/pull/9) now has four Node regression tests. Follow-up review added an explicit foreground callback so a manual music stop while backgrounded clears the host-background latch without restarting audio; a later intentional title/gameplay music start can then work normally. Latest PR head: `f9d5708fa78ee4e4c3adbb8913192559de428182`. Still open and unvalidated.

### Isolated regression checks — December 16, 2026

- **Hero's Trials PR #2:** all six audio-settings tests passed in an isolated Node 22 harness using the exact normalization and localStorage persistence logic. The full recovered-source npm test/lint/build has not run.
- **Hero's Trials PR #3:** all four lifecycle tests passed in an isolated Node 22 harness using the exact lifecycle helper/test logic. The full recovered-source npm test/lint/build has not run.
- **Hero's Trials PR #4:** all three completion-guard tests passed in an isolated Node 22 harness using the exact guard/test logic. The full recovered-source npm test/lint/build has not run.
- **USA Commander PR #9:** all four audio lifecycle helper tests passed in an isolated Node 22 harness using the exact helper/test logic. Full repository npm test, TypeScript, web build and Android build remain unrun.
- These isolated checks reduce risk but do not replace dependency-resolved repository builds, integration validation or physical-device acceptance. No hosted Actions workflows were launched.

### Hero's Trials app-wide audio lifecycle — December 16, 2026

- Continued review found the earlier gameplay lifecycle listener did not cover title/menu music while users were on Main Menu, Shop, Profile, Quests or Settings. The current Hero's Trials [PR #3](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/pull/3) now mounts an audio lifecycle manager above the router and adds pause/resume state to the shared audio engine. It suspends Web Audio and clears the music scheduler on pagehide/visibility hidden, then restores the exact requested menu/battle/boss track only when it remains desired. Manual stop cancels restoration; delayed SFX cannot resume the background AudioContext. GameCanvas now handles gameplay pause/resume only, avoiding duplicate audio lifecycle ownership.
- PR #3 now includes four gameplay lifecycle tests plus two app-wide audio lifecycle tests. All six helper tests passed in isolated Node 22 harnesses. Full recovered-source npm tests, ESLint, typecheck, production build and Android device checks remain outstanding; PR is open and unmerged.

### Additional lifecycle integration hardening — December 16, 2026

- **Hero's Trials:** [PR #3](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/pull/3) received a final focus-loss correction. Android/WebView can emit `blur` while the document still reports visible, so the gameplay-specific lifecycle callback now explicitly stops battle music when it pauses a running game, restores the battle track on lifecycle-owned resume, and stops audio for already-paused gameplay without auto-resuming the run. Four pure lifecycle-helper tests pass under Node 22; React/WebView integration and full repository build remain unvalidated. Latest PR head: `5edfbd16b8586671e3ee40f2f5f0b2d932e06e13`.
- **USA Commander:** [PR #9](https://github.com/mindoblivion/USA-Commander/pull/9) received an additional guard across all nine SFX entry points and commander speech. Audio context creation/resume is blocked while the host is backgrounded, preventing a late gameplay event from waking audio after the music timer was stopped. Four lifecycle-helper tests pass under Node 22; full TypeScript, web/Android build and device acceptance remain outstanding. Latest PR head: `adbaff2e9ae46cec6572e08e57c36835ecbdf237`.
- The isolated helper tests do not replace repository-level test suites or Android acceptance. Both PRs remain open and unmerged; GitHub Actions usage is exhausted.

### Eldmere audio scheduling guard — December 16, 2026

- **Eldmere RPG:** [PR #11](https://github.com/mindoblivion/eldmere-rpg/pull/11) fixes a background/resume defect in the procedural Web Audio engine. The app already suspended its AudioContext, but most one-shot SFX methods could still schedule oscillator/noise sources while suspended; those queued effects could all play on foreground resume. A shared mute/background gate now guards 25 SFX paths, including the shared blip path, danger warning and nested multi-note loops. The looping ambience path uses a separate background-only guard so it can initialize while muted and become audible if the player unmutes later. A four-assertion test was added to the project test:all pipeline.
- PR #11 remains open and unmerged. The source guard coverage was reviewed (24 previously ungated SFX paths plus the existing danger-warning path and one separate ambient background-only guard). The same PR now also includes the hidden-to-visible resume gate in `GameApp`, actual-visible-state checks, and initial-hidden pausing. Both four-assertion helper suites pass in isolated Node 22 logic harnesses; repository esbuild tests, typecheck and production build remain unrun because dependencies are unavailable and Actions quota is exhausted. Latest PR head: `e4959a508353fb68f97de393bcac9e80c3a03d21`.
- **Hero's Trials lifecycle:** [PR #3](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/pull/3) now handles blur/focus, visibilitychange and pagehide/pageshow, explicitly stopping gameplay music on focus loss and restoring it only for lifecycle-owned pauses. Four helper tests pass under Node 22; full app integration remains unvalidated.

- **Hero's Trials pass-and-play replay:** [PR #5](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/pull/5) now resets a completed local multiplayer session to player one on Play Again, clears transient per-session results and dismisses the pass transition before remounting the next run. This prevents a replay from starting only with the last participant. Source-reviewed; browser-level test and full build remain outstanding. Latest PR head: `e52a6fae449a9728d544ebd4c0f05f1f4b4934fa`.

- **Hero's Trials menu audio focus handling:** [PR #3](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/pull/3) now also stops title/menu audio on window blur and restores it on focus, including cases where the document remains visible. The root adapter distinguishes a true hidden-to-visible transition from an unrelated visible-state notification, avoiding premature audio restart. Two new root-lifecycle tests pass in Node 22; the app integration remains unbuilt/unvalidated. Latest PR head: `586c578428578d089dae1b455ca566ae5b506d9e`.

- **USA Commander focus lifecycle:** [PR #9](https://github.com/mindoblivion/USA-Commander/pull/9) now suspends audio on window blur and resumes on focus even when the document remains visible. Its visibility handler resumes only after a real hidden-to-visible transition, preventing a stray visible-state event from undoing a blur pause. Six isolated Node 22 lifecycle tests pass; full repository tests/typecheck/build and Android device acceptance remain unverified. Latest PR head: `2918e86086a51cb1f8b8901738f77098138ef268`.

- **Hero's Trials visibility/focus ordering:** [PR #3](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/pull/3) now tracks actual hidden-to-visible transitions in both the app-wide audio adapter and gameplay lifecycle adapter. A visible-state notification after blur can no longer prematurely restart title music or unpause a still-blurred run. Five gameplay lifecycle tests and two root audio lifecycle tests pass in isolated Node 22 runs. React/WebView build and device validation remain outstanding. Latest PR head: `32258edab64a4222e52e61eccf05e235d46b86dd`.

- **USA Commander scheduled-note silence:** [PR #9](https://github.com/mindoblivion/USA-Commander/pull/9) now zeros the music bus when backgrounded or explicitly stopped, then restores its quiet gain only when a title/gameplay track is actually requested. This prevents short oscillators scheduled before AudioContext suspension from leaking out later when an unrelated SFX resumes the context. Source-reviewed; mocked Web Audio integration coverage remains owed. Latest PR head: `91089f46e9cfd42196407705f2c51c05f49bc4b2`.

- **USA Commander queued-audio cleanup:** [PR #9](https://github.com/mindoblivion/USA-Commander/pull/9) now silences both output buses on background and replaces the SFX bus on foreground; starting a new music scene replaces the music bus. Old one-shot oscillators remain attached to disconnected buses, so frozen AudioContext time cannot make stale explosions, impacts or notes audible when the context later resumes. Source-reviewed; mocked Web Audio node-graph tests remain owed. Latest PR head: `dc4ccc06324fe046910257e61cee639be51ce087`.

- **Bloomline active SFX lifecycle:** [PR #1](https://github.com/mindoblivion/Bloomline/pull/1) now gates procedural SFX on host background state, tracks active native AudioTracks, pauses/flushes active voices on Android backgrounding, and synchronizes voice start with the lifecycle to close a race. Foreground return does not restart old voices; new SFX work normally. The device checklist adds an explicit stale-SFX-after-resume test. Kotlin/Android compilation and physical-device acceptance remain unverified. ViewModel teardown also gates remaining SFX voices before releasing music. A generation counter invalidates SFX work that crosses a background/resume transition or sound-disable toggle. Disabling sound also pauses/flushes currently active AudioTracks immediately; old voices are not restarted when sound is re-enabled. Latest PR head: `db1d998d10eb7657ff28ad7bace878a77a664418`.

- **Eldmere visibility resume ordering:** PR #12 was closed as superseded; its hidden-to-visible resume gate and regression test are now consolidated in [PR #11](https://github.com/mindoblivion/eldmere-rpg/pull/11) so the two fixes share one `test:all` update without a package-script merge conflict.

- **Scrap Yard Simulator queued-audio cleanup:** [PR #94](https://github.com/mindoblivion/ScrapYard-Simulator/pull/94) now silences output buses on host background and replaces the SFX/music buses on foreground, preventing oscillators scheduled before AudioContext suspension from replaying later. The ambient drone keeps its continuous source and has its gain restored. Two Vitest cases cover output-bus replacement and invalid gain; the helper's five logic assertions passed in an isolated Node 22 harness, but the repository Vitest/typecheck/build and device checks remain unrun. Latest PR head: `171c662bfe0483af4aca7cabb4560c0f6733eb98`.

- **Scrap Yard Simulator delayed-SFX race:** [PR #94](https://github.com/mindoblivion/ScrapYard-Simulator/pull/94) now invalidates all 39 delayed sound callbacks whenever the host backgrounds or audio is disabled. This prevents a timer scheduled just before backgrounding from firing after a quick resume and replaying stale chimes/effects. Four generation-gate assertions pass in an isolated Node 22 logic harness; repository Vitest/typecheck/build and device checks remain pending. Latest PR head: `8de53c844cc66a3451aaa80538c0d31df845dd28`.

- **Sand & Steel music fade/resume race:** [PR #615](https://github.com/mindoblivion/Sand-and-Steel/pull/615) fixes a track-change race when Android returns before the previous fade-out timeout completes. The requested replacement now starts after the interrupted fade retires the old element; a stop-request generation prevents obsolete fade callbacks from clearing a newer track. Two Bun regression tests were added, but Bun is unavailable locally and Actions quota is exhausted, so tests/build remain unverified. Latest PR head: `6d284e1dec308d45cab68832fff999ba8401f7be`.


## Live portfolio verification update — December 16, 2026

### Scrap Yard Simulator
- Save-rotation hardening from PR #117 is merged to `main` as `194cd3e915340f13b54995c740dffb30bc02f407`. The current-main rebase includes equal-timestamp copy-selection coverage. Its PR CI run completed successfully.
- Audio lifecycle hardening from PR #118 is merged to `main` as `e2d38beba0621d4024d867313bde4b3b962a2e47`. The change replaces stale SFX/music buses only after a host-muted pause, preserves live buses when background muting is disabled, keeps the ambient bus continuous, invalidates delayed SFX after pause/mute/zero volume, and uses cross-runtime `setTimeout`. All three merge-commit check runs (web, Android compile, build) completed successfully.
- Earlier PR #116 was closed as superseded by #118; it was not merged. Do not count its failed CI run against the final rebased change.
- These are source/CI milestones, not Play release approval. Production signing, final AAB, device acceptance, Play Console declarations, listing assets and closed-testing obligations remain separate gates.

### ScrapRush
- PR #5 (storm-duration sanitization) and PR #6 (flush settings on Android pause and clear held furnace prompt) remain open.
- Both latest available Android workflow attempts failed before any runner steps were recorded (runner ID 0; no step logs). This is not evidence that the code itself failed compilation, but it is also not a passing build. Do not merge either PR until a real Android build and the Java/mobile harnesses run successfully.
- Production AAB, production signing provenance, store listing assets, device acceptance and Play declarations remain outstanding.

### Eldmere RPG
- PR #17 adds sprite rendering/fallbacks, creature portraits, armor previews, and the compact mobile-landscape HUD. Its latest head `dda7e6637408de5d19294cf58e2a8346371169de` has successful build and smoke checks (including compact-landscape and portrait viewport coverage).
- Keep the sprite-pack import as an explicit release dependency: the PR documents that the expected 138-WebP archive is not present in the accessible repository/Library, so the components currently fall back to emoji until the actual files are imported. Do not claim the sprite artwork is integrated merely because the UI mapping is present.
- Android emulator launch used a disposable signing key; no production-signed AAB or physical-device landscape/touch acceptance is confirmed.

### Bloomline
- PR #1 (title/gameplay music and lifecycle-safe audio) and stacked PR #3 (prevent default progress overwriting the save before DataStore hydration) remain open. PR #3 targets PR #1's branch; preserve that dependency order.
- Both are documented as source-reviewed only, without Kotlin compile, unit-test, Android build or physical-device evidence. Keep unmerged until validation is restored.

### Portfolio release gate
- No game is certified upload-ready solely by source changes or a rehearsal APK. For each title, still require: current version/package identity check; production keystore continuity and signed release AAB; Play policy/Data Safety/content declarations; privacy policy and store listing assets; device launch/gameplay/audio/lifecycle acceptance; and the applicable testing-track requirement.
- GitHub Actions availability is inconsistent across projects. Treat a green check as valid only for the exact current commit and workflow; a run that never acquired a runner is an infrastructure failure, not a source-code pass.


### Current default-branch CI snapshot — December 16, 2026
This snapshot is tied to the exact `main` SHAs checked during this pass; a later commit requires a fresh check.

| Game | Main SHA (short) | Latest visible main checks | Release interpretation |
|---|---|---|---|
| Scrap Yard Simulator | `abaf1ea` | No checks attached to the latest documentation-only board commit. The immediately preceding merged audio fix `e2d38be` had successful web, Android-compile and build checks. | Code CI evidence exists for the merged fixes; latest docs commit itself has not been rebuilt. |
| ScrapRush | `8f8f4a6` | Android build passed. | Main baseline build is green; PR #5/#6 attempts have no runner steps and are not validated. |
| Eldmere RPG | `4eab316` | Build, smoke, bundle and Android submission checks passed. | Main CI green. PR #17 also has green build/smoke checks, but artwork archive import and device checks remain. |
| USA Commander | `aecf377` | Web and native Android release verification passed. | Main CI green; still requires production signing and Play/device gates. |
| Sand & Steel | `2d0325f` | Typecheck/suites/production build and rehearsal build passed; production signed-AAB workflow skipped. | Rehearsal only; no uploadable signed AAB established. |
| Bloomline | `33b017b` | Unit tests, lint and Android package builds passed. | Main baseline green; open audio and save-hydration PRs remain unvalidated and stacked. |
| Hero's Trials | `b7db4a9` | No checks attached to current main SHA. | Migration and release validation remain incomplete. |

The CI snapshot does not certify Play policy compliance, production signing, store listing readiness, real-device acceptance, or closed-testing completion.


### Store-art inventory audit — December 16, 2026
Repository file presence is not the same as a final Play Console upload check; dimensions, actual in-game fidelity, and current build/version still need verification.

| Game | Assets found in repository | Remaining listing-art work |
|---|---|---|
| Scrap Yard Simulator | 512px icon, 1024×500 feature graphic, key art, and seven numbered 1920×1080 store screenshots under `play/assets/`. | Recheck all screenshots against the final release candidate and ensure screenshot 04 price matches the live Yard Owner Pass price. |
| ScrapRush | 512px icon and a Canva feature-graphic source documented in `play-readiness/PLAY-CHECKLIST.md`; promo renders and trailer are present. | Export/commit the 1024×500 feature graphic. Capture genuine 16:9 gameplay screenshots from the current v1.3.10 build; promo renders are not valid gameplay screenshots. |
| Eldmere RPG | 512px icon, 1024×500 feature graphic, and four 1280×720 screenshots are present under `store-assets/`. | Retake screenshots on a real device if emoji glyphs render incorrectly; import the missing 138-WebP gameplay sprite pack; verify screenshots against the final release build. |
| USA Commander | Store-art archive exists at repository root; listing and policy docs exist. | Extract/review the archive contents and verify final icon, feature graphic and genuine gameplay screenshot dimensions/claims. No dedicated tracked store-assets folder was found in the root inventory. |
| Sand & Steel | Store-art archive exists at repository root; title/loading artwork and web app icons are present under `public/`. | Inspect the archive's exact Play icon/feature/screenshot contents and capture/verify real Android gameplay screenshots. Web title art is not a substitute for all Play listing assets. |
| Bloomline | A store-assets checklist exists, but its README explicitly states no Play listing artwork or genuine device screenshots are tracked. | Create commercial-cleared 512px icon and 1024×500 feature graphic; capture 2–8 genuine gameplay screenshots from the final physical-device build. Asset licensing for biome/valley images remains a blocker. |
| Hero's Trials | Promotional title artwork exists under `assets/title/`; model/CC0 staging archives are present. | First finish the standalone Android migration, then create/verify Play icon, feature graphic, genuine gameplay screenshots, policy package and listing copy. |

### Additional portfolio integrity findings
- ScrapRush contains historical AAB/APK files (up to v1.3.1 in the root inventory); these are not evidence of a current v1.3.10 production-signed upload candidate. The current checklist still explicitly requires a fresh AAB signed with the documented production upload key.
- Sand & Steel's current main has a green rehearsal and environment-gate workflow, while the production signed-AAB workflow is explicitly skipped. Treat all rehearsal APK/AAB outputs as non-uploadable.
- Hero's Trials remains a source-recovery/migration project, not an Android release candidate: the migration record still identifies Base44 auth/entity dependencies and no complete Android project/Play pipeline in the GitHub repo.


### Android identity / target API cross-check — December 16, 2026

| Game | Android applicationId | Source version | targetSdk | Current release note |
|---|---|---:|---:|---|
| Scrap Yard Simulator | `com.mindoblivion.scrapyard` | `2.0`; workflow computes upload versionCode (blank input = run number + 100) | 36 | Confirm the next generated code is above the actual Play Console code. Gradle's local fallback is deliberately not the release workflow's code. |
| ScrapRush | `com.studiosalvage.scraprush` | `1.3.10 / 27` | 36 | Current source metadata is explicit. Existing older AABs in repo are not the current release candidate. |
| Eldmere RPG | `com.phatass.eldmere` | `1.1.0`; local fallback code 103, CI passes an explicit increasing code | 36 | Check the latest workflow-generated code against Play Console before upload; never upload the fallback build by accident. |
| USA Commander | `com.phatass.usacommander` | `1.0 / 1` | 36 | Confirm the permanent package ID and whether a listing/code already exists before first upload. |
| Sand & Steel | `com.phatass.sandandsteel` | `1.0 / 1` | 36 | Confirm package/listing history before any upload; keep this exact applicationId. |
| Bloomline | `com.aistudio.bloomline.kxmpzq` | `1.0 / 1` | 36 | Confirm package/listing history before any upload; namespace `com.example` is internal and does not change applicationId. |
| Hero's Trials | Not yet established in an Android project | — | — | Do not create a Play listing or reserve a package ID until the standalone Android migration and identity review are complete. |

All six existing Android projects inspected in this pass target API 36. This clears the current target-API floor only; it does not clear production signing, version monotonicity, binary integrity or Play Console review.


### Production signing custody audit — December 16, 2026

| Game | Repository evidence | Current production upload status |
|---|---|---|
| Scrap Yard Simulator | Release workflow requires four owner secrets: keystore Base64, store password, key password and expected upload-cert SHA-256. | No production-signed AAB evidenced. Configure/confirm the correct key and fingerprint, then build and verify the candidate. |
| ScrapRush | Custody document records a documented upload certificate fingerprint and says production-key AABs existed through v1.3.1 / versionCode 18. Current v1.3.10 / code 27 has no production-key AAB yet. | Key continuity must be confirmed against the existing Play listing; configure the three secrets and generate a new signed v1.3.10 candidate. Do not upload old v1.3.1 artifacts. |
| Eldmere RPG | Android workflow uses owner secrets when present; current bundle run produced only a disposable-key rehearsal artifact. No standalone signing-custody file was found at repository root. | No production-signed AAB evidenced. Confirm key continuity, record certificate fingerprint/custody, then build a production candidate. |
| USA Commander | `SIGNING-CUSTODY.md` explicitly says no production upload keystore/fingerprint is present in the repository; five production workflow secrets are required. | Production signing not verified. Owner must confirm listing history and establish/restore the correct upload key before configuring secrets. |
| Sand & Steel | `docs/ANDROID_RELEASE.md` documents an owner-held `Sand-and-Steel.keystore` and passwords outside Git; current main's production release job was skipped while rehearsal passed. | The existence of a documented local key is not proof the current workflow has its secrets or that the AAB matches its fingerprint. Configure/verify the production path before upload. |
| Bloomline | `SIGNING-CUSTODY.md` explicitly says no production upload keystore/fingerprint is recorded; the production workflow is not configured. | Production signing not verified. Confirm first-upload vs existing-listing status, create/restore the correct key and configure the four required secrets. |
| Hero's Trials | No Android project or signing custody workflow exists yet. | Not applicable until Android migration and permanent applicationId are established. |

Never paste keystores, passwords, Base64 key material or private certificate files into chat or commit them to Git. These are owner-controlled release credentials; I can validate the workflow and fingerprint checks without seeing the secret values.


### Open pull-request disposition — December 16, 2026

- **Scrap Yard Simulator:** no open PRs. PR #117 and PR #118 are merged; both have successful CI on their final merged changes.
- **ScrapRush:** PR #5 and PR #6 remain open. Their most recent Android workflow attempts completed without allocating a runner or executing steps; retain both until the Java harnesses, Android build and device lifecycle checks have real pass evidence.
- **Eldmere RPG:** PR #17 remains a draft despite green build/smoke/Android submission checks. The UI code deliberately falls back when the actual WebP asset pack is absent; keep draft status until the generated art archive is imported and the final on-device appearance is reviewed.
- **USA Commander:** no open PRs; the current main commit includes the strike-cooldown pause fix and its main verification check passed.
- **Sand & Steel:** no open PRs; current main includes the WebGL context recovery fix. Rehearsal and environment checks pass, production signing job is skipped.
- **Bloomline:** PR #1 is the audio/music lifecycle foundation; PR #3 is intentionally stacked on #1. Neither has full Kotlin/Android validation. Merge only in dependency order after CI and device acceptance.
- **Hero's Trials:** PRs #1 and #4–#8 remain open across recovery/migration branches. Their bases are intentionally stacked across multiple feature branches; do not merge out of order. The app still lacks a standalone Android release project and Play pipeline.

No remaining open PR in this snapshot qualifies for an evidence-based merge today. The next safe merges require either already-green CI on the exact head plus complete inputs (Eldmere #17's missing binary art) or restored Android validation (ScrapRush/Bloomline/Hero's Trials).


### Hero's Trials — current open-PR dependency graph — December 17, 2026
The recovered offline-first migration work is on `recovery/base44-source-export`, not `main`. The recovery notes record successful web validation on earlier recovery SHAs, but no Android project or physical-device acceptance exists. The latest recovery branch head observed in this pass is `473d11978c8031f01a96e8c792bd82b7cf5a2dc6`; this is not a release build.

Open changes are deliberately stacked:
- PR #1 preserves the recovered Base44 source on main; it remains a draft and should not be merged blindly.
- PR #4 adds run-completion idempotency on top of the recovery branch.
- PR #5 adds integration coverage on top of PR #4.
- PR #8 reports local save failures/quota recovery on top of PR #5.
- PR #6 sanitizes persisted audio settings on top of the recovery branch.
- PR #7 adds app lifecycle audio/gameplay pause on top of PR #6.

The latest visible check runs for PRs #5 and #8 contain only a skipped CodeRabbit check; no application test/build result is present. The branches report clean mergeability, but clean mergeability is not test evidence. Do not merge stacked PRs out of order or merge any of them into main until their full dependency chain has been reviewed, validated, and the standalone migration itself is accepted. This project remains the last portfolio release priority.


### Data Safety / privacy implementation blockers — December 17, 2026

- **Sand & Steel — owner declaration review is mandatory.** The current Data Safety draft explicitly says optional Firebase sign-in transmits account email, display name, provider IDs and sometimes profile-photo URL; Firebase also processes IP/user-agent. The app uploads/reads a save backup to the player's Google Drive after an explicit Backup/Restore action. The draft correctly leaves the “shared” classification provisional and says not to submit until the exact Drive payload/exception is reviewed. Guest play remains available. Crashlytics collection is currently disabled in the manifest; do not add crash logs/diagnostics/device-ID rows unless a release build enables it, and update the policy first. The installed Android WebView sign-in flow is documented as not expected to complete, so decide guest-only versus supported native auth for the shipped binary and align Data Safety with that binary.
- **ScrapRush — owner confirmation remains open.** The source audit says no INTERNET permission, no account, ads, IAP or app-controlled data collection; however its Data Safety sheet explicitly asks the owner to confirm the live policy publisher/contact/effective date, final AAB manifest, and Android Auto Backup/device-transfer treatment. Do not treat the draft sheet as a submitted declaration.
- **Scrap Yard Simulator — verify the final binary against the privacy mirror.** Its docs say saves remain local; Play Billing is the only network path and Android Auto Backup may copy app data. The final AAB manifest, billing library and backup rules must match the submitted Data Safety answers.
- **Eldmere RPG — revalidate final binary.** The store form currently claims no data collected/shared and local-only progress. Reconfirm that the shipped Android dependency/manifest set has no new analytics, crash-reporting, sign-in or network feature before carrying that answer into Play Console.
- **Bloomline and USA Commander — no declaration should be copied blindly.** Require final merged-manifest/dependency review and confirm the published privacy-policy URL/contact before submission; the repository inventory pass did not establish a complete owner-approved Play Console declaration for either title.
- **Hero's Trials — no Play declaration yet.** Finish the offline migration and Android manifest/dependency inventory first; the old Base44 entity/auth architecture is not an acceptable basis for a declaration about a future standalone binary.


### Google Play policy confirmation — December 17, 2026
- Google's current official policy requires new apps and app updates to target Android 16 / API 36 or higher from August 31, 2026. All six existing Android projects inspected above are configured for targetSdk 36; Hero's Trials has no Android target yet. This is a target-API floor, not full compliance.
- If the Play developer account is a personal account created after November 13, 2023, each app must complete a closed test with at least 12 testers continuously opted in for at least 14 days before applying for production access. Confirm the account type/creation date in Console; do not assume this requirement applies without that check.


### Fresh PR check-run verification — December 17, 2026
Exact-head GitHub check runs were re-read after the previous board update.

- **ScrapRush PR #5** (`3898e3c0`) and **PR #6** (`d5dbab75`): GitHub Actions reports the build check as failed, but the corresponding jobs contain **zero runner steps** and no retrievable job log. This is an infrastructure/runner-start failure, not a demonstrated source compilation failure. The code changes were inspected: PR #5's finite clamp handles NaN and both infinities; PR #6 persists an active settings drag before releasing the pointer and resets the furnace hold timer on pause. Both remain unmerged until the Java migration harness, Android build and real-device interruption tests execute successfully.
- **Bloomline PR #1** (`83c3087f`) and **PR #3** (`e48ea06c`): same condition — the Actions job has zero steps and no log archive. No Kotlin compiler, unit test, lint or Android packaging result was produced for these PR heads. PR #3 remains stacked on PR #1; do not merge out of order.
- **Eldmere PR #17** (`dda7e663`): exact-head build, smoke and submit-gradle checks all report success. This is good code/CI evidence for the sprite/HUD changes. The PR remains draft because the actual 138-WebP asset archive has not been located/imported; tests currently permit the file-presence check to skip. Do not represent the sprite art as present until the archive is in the repo and the asset-file check reports PASS.
- **Hero's Trials PR #8** has only a skipped CodeRabbit check; no application test/build workflow is attached to the head. The same absence of automated app checks applies to the current stacked migration workstream.

### Manual review of blocked changes
- ScrapRush PR #5's `clampF` explicitly maps NaN to zero and clamps positive/negative infinity to the finite bounds. The added regression inputs cover NaN, +Infinity, -Infinity and a normal duration.
- ScrapRush PR #6's pause path calls `saveSettings()` while a settings drag is active and preferences exist, then clears held pointers and `furnaceHold`. The change is logically targeted to Android pause interruption; actual lifecycle persistence still needs device verification.
- Bloomline PR #1 correctly nulls/releases an AudioTrack in separate guarded steps and releases a partially constructed candidate in `finally`; PR #3 blocks startup writes while DataStore progress is loading and adds a retryable load-failure state. Neither change has a completed Kotlin/Android build on its current PR head.
- No production release or merge decision is based solely on static source inspection.


### Audio and persistence source review follow-up — December 17, 2026
- The cross-game audio source audit still shows original/procedural title and gameplay themes wired in Scrap Yard Simulator, ScrapRush, Eldmere, USA Commander and Sand & Steel. Bloomline's dedicated title/gameplay PCM engine is implemented on PR #1 but not yet merged; Hero's Trials menu/battle/boss audio remains on its unmerged offline-recovery branch. Music gain is intentionally below gameplay SFX in the projects' source configuration. Physical listening and speaker-level balance are still unverified.
- ScrapRush pause hardening was source-reviewed against the actual LibGDX `pause()` and `saveSettings()` implementations: the interrupted settings slider's in-memory value is flushed before pointer release; furnace hold progress is reset. The Android pause/resume acceptance checklist now covers both.
- Bloomline PR #3's hydration gate is source-reviewed: gameplay navigation remains unavailable until DataStore hydration completes; writes are blocked until `hasLoadedProgress`; cancellation is rethrown; read failures expose a retry instead of silently overwriting progress with constructor defaults. This remains uncompiled on the PR head because its hosted job had no runner steps.
- Hero's Trials PR #8's save path is source-reviewed: the new primary save is committed before backup rotation; a corrupt primary does not cause the only valid backup to be deleted during quota retry; run completion reports `save_failed` if stats, history or profile persistence fails and displays a player warning. The tests are committed but not executed by CI on the current PR chain.
- No additional merge was made during this pass: every remaining candidate is either draft/asset-dependent, stacked, or lacks a completed application build/test on its exact head.


### Cross-repository refresh — December 17, 2026
This pass re-read main SHAs, open PRs, exact-head checks and latest relevant workflow runs.

- **Scrap Yard Simulator:** main remains `80ab732fe0fe7de49b3c2019fe9efddca1278e4d`; CI and Android release build both passed on main code `e2d38beba0621d4024d867313bde4b3b962a2e47`. No open PRs.
- **ScrapRush:** main remains `8f8f4a667371e99c192d5a8aac77482dd3d722a4`; latest main Android build passed. PR #5 and #6 still have failed check runs with zero executed steps. The job-log endpoint returned no log archive, so the root cause cannot be established from GitHub evidence. Do not classify the source changes as either passed or code-broken; rerun only when Actions execution is available, then require Android build and migration harness evidence.
- **Eldmere RPG:** main remains `4eab3165a97a0bf5c303fa85b7a55ec311ba63cf`; main CI passed and Android rehearsal run `49751784922` built versionCode 217, passed Android 34 emulator install/launch, and skipped production AAB signing because production secrets are absent. PR #17 exact head `dda7e6637408de5d19294cf58e2a8346371169de` has green full build/test and Chromium smoke/performance jobs. It remains draft: the 138-WebP archive is absent, so sprite components still use emoji fallbacks; no real-device landscape acceptance has been done. The PR body explicitly keeps it draft until asset import, device acceptance and release gates are met. No merge.
- **USA Commander:** main `aecf37757c7bd255778f58ad4319e8f401444cb5`; latest main CI passed. No open PRs.
- **Sand & Steel:** main `2d0325fdab75e61d0124b8fe999012cfaf67b5d4`; latest environment gate and Android rehearsal workflow passed. This is still not proof of a production-signed AAB. No open PRs.
- **Bloomline:** main `33b017b3f1972489c65d0638b07854d79ba977da`; latest main Android CI passed. PR #1 (music/lifecycle) and PR #3 (save hydration) still have failed checks with zero executed steps and no retrievable job logs. PR #3 is stacked on #1. Keep both unmerged until actual Kotlin tests, lint and Android packaging run on their exact heads.
- **Hero's Trials:** main latest commit is `b7db4a944bfd7905a858b23587454fe1e3e823de` (reverts a misplaced test from the recovery branch). There are no Actions runs on main. PR #1 remains draft and the six migration/fix PRs remain stacked. PR #1's recovery-branch checks failed before any job steps; the log endpoint has no archived log. PRs #4–#8 have no app-test/build checks on their exact heads (only skipped CodeRabbit entries). The current main branch still has no Android release pipeline/package identity, so no Android candidate can be prepared yet.
- **Merge decision:** no additional code PR met the complete evidence bar in this pass. Green main-branch checks do not validate a different PR head, and skipped/zero-step jobs are not passes.

### Current automation constraint
Several exact-head PR jobs (ScrapRush #5/#6, Bloomline #1/#3, Hero's Trials recovery) terminate before any runner step and provide no retrievable logs. This pass cannot prove whether the cause is an Actions usage/billing cap, runner provisioning, or another GitHub service issue. Treat it as an automation blocker; do not weaken branch protection or merge unvalidated code to work around it.


### Scrap Yard Simulator version-code reconciliation — December 17, 2026
- The live Play release checklist previously referenced a stale versionCode 193 / run 49691405528. Re-read the latest Android release workflow [49805065423](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49805065423): GitHub workflow run number 99 plus the documented default offset of 100 produces **versionCode 199**, versionName 2.0.
- The workflow's Resolve version step, Android build/JVM tests, release rehearsal, AAB signature integrity and 16 KB checks all passed. Production-key decode, signed production AAB build, and AAB upload were skipped because the four production signing secrets are not configured.
- Updated play/RELEASE_CHECKLIST.md to cite current main CI run 49805065477 and Android rehearsal 49805065423, and to distinguish the CI-generated versionCode 199 from the unknown last code uploaded to Play Console. The master priority table now reports 199 as the latest rehearsal code. The actual next Play upload code must still be checked against Play Console before release.


- **Scrap Yard Simulator QA paperwork refresh:** `play/RELEASE_CHECKLIST.md` and `play/DEVICE-ACCEPTANCE.md` now both point to the current versionName 2.0 / versionCode 199 rehearsal (run `49805065423`). The current disposable APK artifact is `17004157745`; debug APK `17003912869`; R8 mapping `17003518978`. These files explicitly prohibit Play upload of the disposable-key APK. Device acceptance itself remains pending.


### CI retry attempt — December 17, 2026
I retried the four failed Actions jobs that were previously terminating before runner initialization:
- ScrapRush PR #5 Android build: retry attempt 8, job `154162982835` — failed with zero executed steps.
- ScrapRush PR #6 Android build: retry attempt 8, job `154162995607` — failed with zero executed steps.
- Hero's Trials PR #1 recovered-source build: retry attempt 6, job `154163023639` — failed with zero executed steps.
- Hero's Trials PR #1 Android rehearsal: retry attempt 5, job `154163006512` — failed with zero executed steps.

The rerun requests were accepted by GitHub, but the new attempts again ended before any workflow step ran. This confirms that simply retrying these jobs does not restore runner execution. It does **not** establish a source-code compilation failure. No merge was made.

Bloomline PR #1 and #3 still have no associated GitHub Actions PR workflow runs for their current exact heads. Their green main-branch checks do not validate the PR changes.

### Asset archive inventory refresh
- Eldmere main has a growing set of individual prop WebP assets and store art, but the required 138-WebP character/creature/armor sprite archive is still not present in its main Git tree. The existing prop assets do not satisfy that missing sprite dependency.
- Bloomline has staged Blender/CC0 archives and biome image assets in its tree; the remaining explicit store-asset blocker is cleared only when the owner confirms the biome imagery is commercially licensed/owned and final Play listing screenshots/feature art are present.
- Hero's Trials has staged model archives and a few GLB assets, but still has no Android workflow or Android app project on main. Staged 3D assets do not resolve the migration/release-pipeline blocker.


### December 17 continuation — CI retries and candidate documentation
- **ScrapRush:** retried PR #5/#6 Android jobs. GitHub accepted the retries, but attempts 8/8 still failed before any runner step (new job IDs `154162982835`, `154162995607`). Current main Android build remains green at v1.3.10 / versionCode 27, source `8f8f4a667371`, run [49698046547](https://github.com/mindoblivion/ScrapRush/actions/runs/49698046547). Updated `play-readiness/PLAY-CHECKLIST.md` and `play-readiness/DEVICE-ACCEPTANCE.md` to the current build and artifact IDs: debug [16953898196](https://github.com/mindoblivion/ScrapRush/actions/runs/49698046547/artifacts/16953898196), rehearsal [16953037764](https://github.com/mindoblivion/ScrapRush/actions/runs/49698046547/artifacts/16953037764) (**NOT FOR PLAY**).
- **Eldmere:** updated `RELEASE.md` and `DEVICE_TEST.md` from stale versionCode 206/211 references to the current main Android rehearsal, versionCode **217**, run [49751784922](https://github.com/mindoblivion/eldmere-rpg/actions/runs/49751784922), on main commit `4eab3165a97a`. Current QA artifacts: rehearsal [16975604617](https://github.com/mindoblivion/eldmere-rpg/actions/runs/49751784922/artifacts/16975604617) (**NOT FOR PLAY**) and debug [16976063694](https://github.com/mindoblivion/eldmere-rpg/actions/runs/49751784922/artifacts/16976063694). Full main CI [49751784993](https://github.com/mindoblivion/eldmere-rpg/actions/runs/49751784993) passed.
- **Hero's Trials:** retried both PR #1 failed jobs. Attempts 6 (recovered-source build) and 5 (Android rehearsal) again ended with zero executed steps (job IDs `154163023639`, `154163006512`). Main still has no Android project/workflow; migration remains a prerequisite.
- **Bloomline:** no PR Actions workflow runs are associated with current PR #1/#3 exact heads; their source changes remain unvalidated and PR #3 remains stacked on PR #1.
- These retries do not justify merging. The failures are pre-runner and therefore provide no source test results.


### USA Commander and Sand & Steel QA reference refresh — December 17, 2026
- **USA Commander:** latest main CI [49750115531](https://github.com/mindoblivion/USA-Commander/actions/runs/49750115531) passed on `aecf37757c7b`, including offline Android bundle sync, Firebase-absence check, Android unit tests, release lint, APK/AAB build, ephemeral signer, 16 KB and merged-manifest no-INTERNET checks. Updated `PLAY.md` and `DEVICE-ACCEPTANCE.md` to this run. Artifact [16974839521](https://github.com/mindoblivion/USA-Commander/actions/runs/49750115531/artifacts/16974839521) is CI-only and **NOT FOR PLAY**. Version remains 1.0 / code 1; device test and production upload-key build remain outstanding.
- **Sand & Steel:** latest Android rehearsal [49751424440](https://github.com/mindoblivion/Sand-and-Steel/actions/runs/49751424440) passed test suite, typecheck, web-to-Android sync, temporary signer verification, 16 KB checks and APK build. Production release job was skipped. Updated `docs/ANDROID_DEVICE_ACCEPTANCE.md` to current main commit `2d0325fdab75`, version 1.0 / code 1, rehearsal artifact [16976777614](https://github.com/mindoblivion/Sand-and-Steel/actions/runs/49751424440/artifacts/16976777614) (**DO NOT UPLOAD**). Physical device acceptance and production signing remain outstanding.
- **Scrap Yard Simulator:** the documentation-only main update [50011637948](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/50011637948) passed CI; the previous code-bearing Android rehearsal 199 remains the latest validated APK candidate.


### Follow-up validation and branch synchronization — December 17, 2026
- **Sand & Steel:** the newer Android rehearsal [run 50012237922](https://github.com/mindoblivion/Sand-and-Steel/actions/runs/50012237922) completed successfully after the previous checklist update. Its rehearsal APK/AAB remains temporary-key QA only; the production release job was skipped.
- **USA Commander:** the latest documentation-refresh CI run [50012222978](https://github.com/mindoblivion/USA-Commander/actions/runs/50012222978) remains pending with no jobs created. Do not interpret this as a source failure or a pass; no runner validation has occurred yet.
- **ScrapRush:** documentation-only main commits triggered Android CI runs [50011981042](https://github.com/mindoblivion/ScrapRush/actions/runs/50011981042) and [50011986510](https://github.com/mindoblivion/ScrapRush/actions/runs/50011986510), both failed before any job steps. The main code baseline's last successful Android build remains [49698046547](https://github.com/mindoblivion/ScrapRush/actions/runs/49698046547). These new failures do not test or invalidate the gameplay source.
- **ScrapRush PR #6:** synchronized its device-acceptance checklist with current main release-candidate metadata while preserving its two new pause-interruption checks (settings slider persistence and furnace hold reset). Branch commit: `8129e1e58d025c28f725151ec6551ea307cbd253`. PR remains unmerged pending exact-head Android CI and device acceptance.
- **Eldmere PR #17:** rechecked the full feature branch tree; the expected optimized sprite archive and the referenced item/creature/armor WebP files are still absent. The PR's sprite test explicitly skips on-disk file verification until import. Keep the PR draft; the user's ownership/commercial-use confirmation is recorded in `web/SPRITE_ASSET_IMPORT.md`, but that does not substitute for the missing files or a third-party component licence review.


- **ScrapRush PR #6 exact-head check:** after the device-checklist sync, PR head `8129e1e58d025c28f725151ec6551ea307cbd253` received Android workflow run [50012883286](https://github.com/mindoblivion/ScrapRush/actions/runs/50012883286). The build job failed with an empty step list; no compiler, harness, or Gradle command ran. This is a runner/queue-level validation failure, not a code-level test result. PR #6 remains unmerged.


### December 17 — latest validation refresh
- **USA Commander:** main CI [50012222978](https://github.com/mindoblivion/USA-Commander/actions/runs/50012222978) completed successfully on `cf3be2e8a5b7`. All build/verification steps passed, including save migration/corruption recovery, offline Android sync, Firebase absence, Android unit tests, release lint, APK/AAB packaging, ephemeral signer checks, 16 KB compatibility and offline merged manifest. Artifact [17095548215](https://github.com/mindoblivion/USA-Commander/actions/runs/50012222978/artifacts/17095548215) is disposable CI QA only and **NOT FOR PLAY**. Updated `PLAY.md` and `DEVICE-ACCEPTANCE.md` to this candidate; version remains 1.0 / code 1.
- **Sand & Steel:** latest Android rehearsal [50012237922](https://github.com/mindoblivion/Sand-and-Steel/actions/runs/50012237922) completed the full test/typecheck/sync/AAB/APK/signature/16 KB pipeline. Artifact [17096323442](https://github.com/mindoblivion/Sand-and-Steel/actions/runs/50012237922/artifacts/17096323442) is temporary-key rehearsal only. Updated `docs/ANDROID_DEVICE_ACCEPTANCE.md` to this exact candidate.
- **Bloomline correction:** current PR #1 head `83c3087fdd49` has workflow [49737675449](https://github.com/mindoblivion/Bloomline/actions/runs/49737675449), and PR #3 head `e48ea06cd7a9` has workflow [49844792269](https://github.com/mindoblivion/Bloomline/actions/runs/49844792269). Both jobs failed before creating any steps. Earlier wording that no PR workflow runs existed was inaccurate; the precise status is that workflows exist but runner execution never began. No source tests ran.
- **ScrapRush:** PR #6's checklist-only synchronization commit `8129e1e58d02` also received run [50012883286](https://github.com/mindoblivion/ScrapRush/actions/runs/50012883286), which failed with an empty step list. This remains an infrastructure-level validation failure, not a source test result.


### Hero's Trials migration inventory correction — December 17, 2026
The recovery branch does already define a proposed Capacitor package identity: `com.mindoblivion.herotrials` in `base44-source/capacitor.config.ts`. Its Android rehearsal workflow dynamically generates the Android project with `npx cap add android`, syncs the web build, compiles a debug APK and release AAB, and signs the rehearsal AAB with a disposable key. Therefore, the precise blocker is **not absence of an intended package ID or all Android build automation**: it is that this migration remains on the draft recovery PR, no Android project is committed on main, no production signing/upload workflow exists, and the recovery workflow has not completed runner execution. The package ID must still be checked against any existing Play Console listing before first production upload. The migration workflow currently uses `npm install` without a committed npm lockfile, so dependency resolution is not fully reproducible; add and validate a lockfile before calling this pipeline release-grade.


### Latest documentation-triggered release rehearsals — December 17, 2026
- **USA Commander:** the updated release/device guide commit received another full main CI pass, [run 50013409989](https://github.com/mindoblivion/USA-Commander/actions/runs/50013409989). Its CI-only artifact [17097315503](https://github.com/mindoblivion/USA-Commander/actions/runs/50013409989/artifacts/17097315503) is disposable-key QA only and **NOT FOR PLAY**. This is a docs-refresh build on the same app version 1.0 / code 1; no production signing or Play upload occurred.
- **Sand & Steel:** the latest device-guide refresh triggered another successful full Android rehearsal, [run 50013307350](https://github.com/mindoblivion/Sand-and-Steel/actions/runs/50013307350). Its practice AAB artifact [17096921653](https://github.com/mindoblivion/Sand-and-Steel/actions/runs/50013307350/artifacts/17096921653) is temporary-key rehearsal only and **NOT FOR PLAY**. The production release job was skipped.
- These runs confirm the documentation changes did not break either Android build. They do not replace physical-device acceptance, production signing, or Play Console verification.


### Eldmere PR #17 verification correction — December 17, 2026
- The exact PR head `dda7e6637408` **did receive a complete successful validation**, run [49916258553](https://github.com/mindoblivion/eldmere-rpg/actions/runs/49916258553): `npm ci`, production build, full `test:all`, Chromium smoke at the tested viewports, and performance tests all passed. This supersedes any earlier blanket wording that the PR had no source-validation result.
- The asset-import gate is still genuinely incomplete: the PR itself documents that `web/public/assets/items/` is absent and the on-disk sprite test therefore skips file-existence verification. The user-created 138-WebP archive remains unavailable in the repository/accessible attachments.
- The PR is still draft and GitHub currently reports it non-mergeable. It is 76 commits ahead and 2 behind main; main's two post-branch commits update `DEVICE_TEST.md` and `RELEASE.md`, both files also touched by the PR. Reconcile those latest release/device instructions and rerun CI after syncing before reconsidering merge. Real-device landscape acceptance and production signing remain outstanding.


### Eldmere PR #17 branch synchronization — December 17, 2026
- Reconciled the two main-branch release/device documentation updates into `feature/eldmere-sprite-assets` without dropping the sprite integration notes. Created merge commit `89755ea4db354304362cbf061e7e31792c38e039` with both branch heads as parents.
- Branch is now based on current main (0 commits behind; 77 commits ahead) and GitHub refreshed PR #17 as mergeable. Fresh exact-head CI is running: build/full test suite [50014107295](https://github.com/mindoblivion/eldmere-rpg/actions/runs/50014107295), plus Android dependency-submission workflow [50014097729](https://github.com/mindoblivion/eldmere-rpg/actions/runs/50014097729).
- This resolves the documentation divergence, **not** the release blockers. Keep PR draft: the actual WebP pack is still absent, sprite file-existence verification still skips, and no physical-device landscape acceptance or production signing has occurred.


### Eldmere synced-branch CI progress — December 17, 2026
- On the new merge commit `89755ea4db354304362cbf061e7e31792c38e039`, the exact-head build job in [50014107295](https://github.com/mindoblivion/eldmere-rpg/actions/runs/50014107295) completed successfully: clean `npm ci`, production build and the full `npm run test:all` suite.
- The Chromium smoke/performance job in the same run has installed its browser dependencies and is still executing `npm run test:smoke`; do not mark the whole workflow green until that job and `test:perf` complete.
- The Gradle dependency submission workflow [50014097729](https://github.com/mindoblivion/eldmere-rpg/actions/runs/50014097729) is progressing separately. It is not an Android app release build.


### Eldmere synced-branch CI final result — December 17, 2026
- Exact synced PR #17 head `89755ea4db354304362cbf061e7e31792c38e039` passed both jobs in [workflow 50014107295](https://github.com/mindoblivion/eldmere-rpg/actions/runs/50014107295): production build + full `test:all`, and Chromium `test:smoke` + `test:perf`. All steps completed successfully.
- The separate Gradle dependency-submission workflow [50014097729](https://github.com/mindoblivion/eldmere-rpg/actions/runs/50014097729) also completed successfully. This submits dependency metadata; it is not an Android release build.
- PR #17 now has successful exact-head web validation after branch synchronization. It remains **draft / not ready to merge** because the user-created 138-WebP sprite archive is still absent, actual asset import/file checks have not been completed, and landscape touch/visual acceptance on a physical device is outstanding. Production signing and Play Console declarations are also still release gates.


### Cross-game Play listing asset audit — December 17, 2026
- **USA Commander:** `STORE_LISTING.md` confirms listing copy is drafted, but it explicitly leaves artwork inspection and genuine screenshots open. The repo contains `usa-commander-store-assets.zip`; its contents have not yet been verified against Play dimensions or the final release build. Do not mark the icon/feature graphic complete based only on the archive existing. Device screenshots and final-release authenticity checks remain outstanding.
- **Sand & Steel:** `docs/play/listing.md` confirms the 512×512 icon is tracked and ready, while the 1024×500 feature graphic is an external Canva file (not in the repo) and there are **no genuine screenshots**. The listing itself remains a draft awaiting owner approval. Capture 2–8 real screenshots from the final Android candidate; exclude features outside the locked Colosseum scope.
- **Bloomline:** `store-assets/README.md` confirms **no Play artwork and no genuine device screenshots are tracked**. Need a 512×512 icon, 1024×500 feature graphic and 2–8 genuine gameplay captures. Commercial redistribution rights for biome/valley images and launcher artwork remain unresolved; do not submit those images until documented.
- **ScrapRush:** the asset inventory documents an in-game icon, 1920×1080 key art, a full UI kit, 20+ low-poly models, and numerous synthesized combat/UI sound effects plus title and battle music. The 1920×1080 key art is not the required 1024×500 Play feature-graphic format; verify or create a compliant export. The current repo also has three asset ZIP archives whose contents need explicit inventory before claiming all store assets are ready. Real current-build screenshots remain a separate Play requirement.
- These findings are based on the checked-in listing/asset documentation and repository tree. They are not a visual inspection of ZIP contents; no archive has been marked verified merely because it exists.


### Repository pull-request and asset-availability sweep — December 17, 2026
- Rechecked all seven game repositories: ScrapYard Simulator, USA Commander and Sand & Steel currently have no open PRs; ScrapRush has PRs #5/#6; Eldmere has PR #17; Bloomline has PRs #1/#3; Hero's Trials has the six-PR recovery/feature chain (#1, #4, #5, #6, #7, #8). No additional open PRs were present in the queried repositories.
- ScrapRush #5/#6 and Bloomline #1/#3 are GitHub-mergeable, but their latest exact-head Android CI workflows remain failed before any runner steps. Mergeability is not validation; keep them open until the project tests/builds actually execute successfully. Do not burn Actions runs while the known monthly usage constraint remains unresolved.
- Repeated Library + current-conversation file search for Eldmere's 138-WebP archive and its named sprite categories found no archive. The only superficially related Library hits were unrelated OSRS skillcape reference sheets and old Sand & Steel loading-art install scripts; none is the requested Eldmere asset pack. No substitute artwork has been imported or claimed as the missing pack.


### Hero's Trials recovery reproducibility check — December 17, 2026
- Re-inspected the complete recovery-branch tree and `base44-source/package.json`: it defines `build`, `lint`, `typecheck`, Node test, and Capacitor bootstrap/sync scripts, but the branch contains no `package-lock.json`, `npm-shrinkwrap.json`, `pnpm-lock.yaml`, or `yarn.lock`. The Android rehearsal workflow's use of `npm install` is therefore not reproducible against a committed dependency graph.
- This cannot safely be fixed by fabricating a lockfile from the manifest: the repository needs a real dependency resolution with the intended npm version, followed by a clean `npm ci`, test, lint, typecheck, web build, and Android rehearsal. That work remains blocked on a runner/environment capable of installing dependencies; no lockfile or green validation is claimed.


### Hero's Trials — achievement reward progression fix authored — December 17, 2026
- On recovery branch `recovery/base44-source-export`, fixed a gameplay progression hole: the Achievements tab previously displayed gold/title rewards for completed achievements but had no claim action, so players could never receive those rewards.
- Added persistent, idempotent `claimLocalAchievementReward` handling; stores claimed achievement IDs and earned titles in the validated local save, awards gold once, and reports save failures. Updated the quest/achievement UI with Claim reward / Claimed states and a clear storage-failure message. Extended the local-profile tests for reward persistence, duplicate-claim prevention and invalid rewards.
- Changes are committed on the recovery branch in three commits: `30db92f` (repository reward handling), `927a3a3` (UI), `19df3da` (tests). **Not merged to main.** No CI run was started because the current monthly Actions capacity constraint remains unresolved; syntax/build/test validation is still required before merging. This feature is staged on the existing PR #1 recovery chain.

- Follow-on save-integrity fix authored on Hero's Trials recovery branch: `updateLocalProfile` previously replaced the entire `quest_progress` object on any partial update. That could erase already-claimed quest/achievement rewards, earned titles, achievement completion flags, and higher cumulative counters when a caller submitted only a subset of progress. It now merges progress, unions durable claim/title/unlock arrays, preserves the maximum of cumulative numeric counters, and merges per-enemy kill counts without regression. Added a regression test covering partial updates and lower incoming values. Commits: `b6e301a` (merge behavior), `b1f926e` (test). Still unvalidated by CI and not merged to main.

- Further achievement-economy correction on Hero's Trials recovery branch: tracing the new claim UI into `Game.jsx` exposed a duplicate-payout path because the existing run-end handler was already paying achievement gold and adding titles automatically. New completions now enter `pending_achievement_rewards`; the player claims gold/title once, and the claim removes the pending entry. Existing saves with legacy `achievements_done` but no pending entry are treated as already paid, preventing retroactive double payouts. The claim helper rejects unearned IDs, and tests cover pending claims, one-time payout, legacy paid rewards, and unearned claims. Commits: `5f5d3ac` (legacy-safe claim gate), `ff82ef6` (queue rewards at run completion), `af2c54f` (legacy UI state), `239dfd7` and `a403400` (regression tests). The recovery branch is now 193 commits ahead of main and 0 behind; no PR workflow is attached to the current head. Still not CI-validated or merged.

- Additional Hero's Trials save-failure handling: `updateLocalProfile` previously ignored the boolean result from `writeSave`, so run completion could silently present unsaved progression as successful. It now returns an explicit `save_status`; the gameplay screen displays a visible storage warning when profile progression cannot be committed. Added a quota-failure regression test proving the prior save remains intact and the update reports `save_failed`. Commits: `28f071b` (repository status), `f873d50` (gameplay warning), `cf0e8b6` (test). Still pending execution of local tests/build and CI; not merged.

- Validation refresh, Dec 17: Hero's Trials PR #1 current exact head `cf0e8b6582ba91ae6a387104fc6313ade833a7b9` is 196 commits ahead / 0 behind main and GitHub reports mergeable, but remains draft. Its Android rehearsal run `50098070034` failed three seconds after creation; the sole job has an empty step list and the job-log download returns BlobNotFound. No dependency install, lint, tests, web build, or Android build ran. This is an infrastructure/pre-run failure, not evidence that the newly authored code passed or failed. Do not merge or repeatedly rerun while Actions capacity is exhausted.

- Hero's Trials follow-up static review found one more progression edge case: a partial profile update could replace `pending_achievement_rewards` with an empty array and strand an earned reward before it was claimed. Added that queue to the monotonic union-merge set and extended the partial-update regression test to prove a pending reward survives an incoming empty list. Commits: `173fbb4` and `331b2db`. This is static source/test authoring only; Actions remains blocked before job steps, so no test/build pass is claimed.

- Hero's Trials completed-run durability fix: `recordRunStats` now returns the actual `writeSave` result instead of silently returning no status. `Game.jsx` carries the completed run's +1 run / +kills totals into the main profile write only when the first stats write failed, and uses those effective totals for achievement and item-unlock thresholds. This avoids both dropped run totals on a transient first-write failure and double-counting when the first write succeeded. Added a save-system regression test for explicit failed-write reporting. Commits: `45d97a0`, `6774b82`, `f17d0eb`. Static review only; CI/test/build validation still blocked before steps.

- Hero's Trials latest recovery head is now `f17d0eb247f9b3f084537b552ec553ecb4bb7224`, 201 commits ahead / 0 behind main; PR #1 remains draft and GitHub reports mergeable. Both exact-head workflows (`50098743074` recovered-source build and `50098743085` Android rehearsal) failed with a single job each and no steps; logs unavailable. This confirms validation is still not executing. Do not merge on the strength of mergeability alone.

- Hero's Trials run-history failure visibility: the game previously ignored `addLocalRun()` returning `null` when the bounded run-history write failed (for example, localStorage quota exhaustion). The run-end screen now displays a separate warning distinguishing run-history loss from core progression-save failure, and a regression test verifies the repository reports the failed write without inventing a saved entry. Commits: `bc40e1e` (UI handling), `d84691f` (test). Still static-only; no successful CI/build evidence.

- Latest Hero's Trials source workflow `50098939640` for exact head `d84691f0f851231024ffa4768efb340c66d04c5c` completed as failure with one job and no steps/logs. No lint, tests, or build executed. This is the latest observed CI result for the preceding run-history persistence commit; subsequent commits are likewise not validated. Keep PR #1 draft and unmerged.

- Hero's Trials additional cross-tab progression integrity fix: pending achievement rewards are intentionally union-merged to prevent partial profile updates from dropping earned claims, but a stale tab could otherwise reintroduce a reward already claimed in another tab. `mergeQuestProgress` now filters pending rewards against the merged terminal `claimed_achievements` set. Added regression coverage proving a stale pending entry cannot resurrect a claimed reward or pay it twice. Commits: `29b7622` and `6467265`. Current recovery PR #1 head: `646726559879a4625f66f0a0c11cad46a4be3d79`, 205 commits ahead / 0 behind main, draft and mergeable. No workflow run is attached to this newest head; prior jobs still failed before steps, so validation remains outstanding.

## Store-art archive inventory recheck (Dec 17)

- USA Commander `usa-commander-store-assets.zip` was inspected at the ZIP central-directory level: it contains a 1024×500 feature-graphic filename and three 1920×1080 screenshot filenames, plus a README. It contains no Play 512×512 icon. Android launcher mipmaps exist, but a dedicated listing icon still needs export/verification. Archive contents are not yet visually reviewed, so screenshots cannot yet be certified as genuine current-build gameplay.
- Sand & Steel `sand-and-steel-store-assets.zip` contains a 1024×500 feature graphic, three 1920×1080 screenshot files, a promo render, and README; it contains no dedicated Play icon. The repo does have `public/icons/icon-512.png`, which is a candidate listing icon but still needs visual/Play-format validation. Screenshots remain unverified against the current Android candidate.
- ScrapRush `ScrapRush-assets-v3.zip` contains title/game-over/hub artwork, extensive UI, models, effects, SFX and title/battle music, plus `art/icon_512.png`; it does not contain a 1024×500 feature graphic or obvious genuine Play screenshots. Existing 1920×1080 key art is not a substitute for the required feature-graphic aspect ratio. Export a compliant feature graphic and capture current-build gameplay screenshots.
- Bloomline still has no tracked Play icon, feature graphic or screenshots; the store-assets README is a planning note, not the assets themselves.
- Eldmere and Scrap Yard Simulator have dedicated icon/feature/screenshot files in their current trees; visual review and current-build/device matching remain outstanding.
- ZIP review here confirms entry names only. Image contents, actual pixel dimensions, licensing metadata, and whether screenshots match the latest Android builds have not been visually verified.

- Hero's Trials additional storage-failure integrity pass: `spendGold` now returns the actual durable-write result; `addGold` returns the persisted balance rather than an unsaved in-memory amount; character/permanent-upgrade unlock helpers return explicit success/failure; and daily rewards are not acknowledged if their write fails, leaving them retryable. Added regression tests for quota failures across currency, unlock and daily-reward operations. Commits: `c45af96`, `f51f895`, `5671fb9`, `fbf693d`, `ad48952`, `1a616e1`. Static review/test authoring only; no successful runner validation. Recovery PR #1 latest head `1a616e18c2743af3370f53d9a631e603314a26dd`, 211 commits ahead / 0 behind main; remains draft. GitHub's mergeability field is currently indeterminate; do not merge.


## Connected-GitHub follow-up — December 17, 2026

This addendum records the latest PR and release-gate verification. It supersedes earlier statements in this document where a later repository state differs.

- **ScrapRush:** PRs [#5](https://github.com/mindoblivion/ScrapRush/pull/5) and [#6](https://github.com/mindoblivion/ScrapRush/pull/6) remain open. #5 clamps persisted storm duration to a finite 30-day bound; #6 saves an interrupted settings-slider drag and clears an interrupted hold-to-confirm action on Android pause. Neither has an approving review or a verified successful current-head Android workflow. Keep both unmerged until the actual Android regression/build checks execute; GitHub mergeability is not test evidence.
- **Bloomline:** PRs [#1](https://github.com/mindoblivion/Bloomline/pull/1) and [#3](https://github.com/mindoblivion/Bloomline/pull/3) remain open. #3 now explicitly catches non-cancellation DataStore hydration failures, presents a retry state, and prevents persistence of constructor defaults before a successful load. This addresses the previously recorded indefinite-loading/data-loss review concern at source level, but the PR changes only the ViewModel and navigation files; the requested regression test for failed hydration is still absent. Do not mark the review fully closed or merge without that test and a successful Android test/build run.
- **Eldmere:** PR [#17](https://github.com/mindoblivion/eldmere-rpg/pull/17) is still open and draft. Its branch is synchronized with main and the exact synchronized head passed production web build, full test suite, Chromium smoke/performance checks, and dependency submission workflow (see run [50014107295](https://github.com/mindoblivion/eldmere-rpg/actions/runs/50014107295)). It remains blocked on importing the creator's actual 138-WebP pack: the sprite file-existence test currently reports SKIP while `web/public/assets/items/` is absent. The physical-device mobile-landscape acceptance and production signing gates also remain.
- **Hero's Trials:** PR [#8](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/pull/8) remains open and has two substantive review findings: run completion still performs independent stats/history/profile writes without an idempotent recovery journal, and backup rotation can overwrite a valid backup with a corrupt primary save. Keep #8 unmerged until both cases have regression coverage and a successful standalone validation. The broader recovery PR #1 has continued to accumulate source changes, but hosted workflows have failed before executing steps; those changes remain static-review-only, not validated.
- **Scrap Yard Simulator, USA Commander, and Sand & Steel:** no open code PRs were returned by the latest repository sweep. This means there is no queued PR to merge, not that the physical-device or Play Console gates are complete. Scrap Yard's current device checklist still requires real-phone save/audio/lifecycle and long-session checks; USA Commander and Sand & Steel likewise retain physical-device acceptance and production signing/listing verification.

### Immediate engineering actions

1. Add a focused Bloomline failed-hydration regression test (including proof that retry can recover and no default state is persisted on failure), then validate with the Android unit suite when runner capacity is available.
2. Replace Hero's Trials run-end multi-write sequence with a durable idempotent completion record/recovery mechanism; rotate backups only from a validated primary save. Test interrupted writes at each boundary.
3. Import the actual Eldmere sprite archive, run `npm run test:sprite-assets` and require the file check to report PASS (not SKIP), then inspect inventory/equipment/Bounty/Treasure UI.
4. Keep all production upload gates closed until the original upload-key fingerprint, production-signed AAB, genuine current-build screenshots, device acceptance and Play Console declarations are verified.

**Validation constraint:** Do not trigger repeated GitHub Actions reruns while the account's monthly allowance is exhausted. Use local/offline checks where a trustworthy environment exists, and record runner-start failures separately from code/test failures.


## Engineering follow-up — December 17, 2026 (continued)

- **Hero's Trials PR #8:** Re-reviewed the exact PR head (fix/report-local-run-save-failures). The primary-first save write and backup-preservation logic are now present, with regression tests covering corrupt-primary preservation and quota retry when the backup is the only recoverable copy. This resolves the earlier backup-rotation concern at source level. A separate high-risk gap remains: completeLocalRun commits run stats, run history and profile progression as three independent writes. If one succeeds and a later one fails, the run reports save_failed, but a retry after reload can duplicate stats/rewards. A detailed review comment was added to PR #8 requiring a durable per-run recovery record (or one atomic completion record) and fault-injection tests at each persistence boundary. Do not merge yet.
- **Bloomline PR #3:** Re-reviewed the exact stacked branch. The loader correctly remains fail-closed after non-cancellation exceptions, exposes Retry, and gates persistence until successful hydration. A detailed review comment was added requiring deterministic coverage for failed DataStore reads, blocked writes/background persistence during failure, and successful retry hydration. The ViewModel currently constructs its repository internally, so a small injectable seam may be needed. Do not merge yet.
- No GitHub Actions runs were launched; the monthly allowance remains exhausted. These are source-review findings and review comments, not claims of passing Kotlin/Node/Android builds.


## Portfolio sweep — December 17, 2026 (continued)

A fresh open-PR sweep across all seven repositories found no open PRs in Scrap Yard Simulator, USA Commander or Sand & Steel; this is not evidence that device/store acceptance is complete.

- **ScrapRush #5:** Reviewed the changed Java sanitization and migration-harness tests. The 30-day bound uses the shared finite float clamp, which normalizes NaN and clamps positive/negative infinity; regression cases cover NaN, both infinities and an ordinary value. No source defect found in the reviewed patch. Still require a successful current-head Android build/test and physical-device regression before merge.
- **ScrapRush #6:** Reviewed pause handling. An interrupted settings-slider drag calls the existing preference flush before clearing pointer state; an interrupted furnace hold is reset so it cannot resume partially completed. The device checklist now includes both interruption cases. No source defect found in the reviewed patch; current-head Android validation and device acceptance remain outstanding.
- **Eldmere #17:** Rechecked PR metadata and changed-file list. The 138-WebP asset archive is still not in the accessible repository tree; the item asset directory is absent, so runtime fallback remains active and asset-presence check is not a PASS. Keep draft until the creator's actual archive is available, imported and verified.
- **Hero's Trials #8:** Rechecked the production completion service and its integration tests. Its in-memory run guard protects duplicate callbacks only within one mounted game session; it is not a durable recovery mechanism. Stats, run history and profile progression remain separate persistence writes. A failed later write followed by app restart/retry can replay earlier successful mutations. This is still a release-blocking data-integrity issue; do not merge until a durable idempotency/recovery design and fault-injection tests cover restart between writes.
- **Bloomline #3:** Rechecked current source and PR metadata. The load failure state and retry are implemented, but no ViewModel regression test is included. The missing test request remains open; no Android compile/test run was attempted.

No GitHub Actions workflows were triggered. Source review only; no new build, emulator or device validation is claimed.


## Scrap Yard Simulator — save-backup disclosure correction — December 17, 2026

- Found a mismatch between Android runtime configuration and store/privacy documentation: `allowBackup=false` plus explicit root exclusions in `data_extraction_rules.xml` and `backup_rules.xml` disable Android cloud backup and device-to-device transfer for private app data, while the EN/ES privacy policies previously implied Android backup could include saves.
- Updated both public GitHub Pages policy documents (English and Spanish), both in-repository EN/ES policy copies, the Data Safety worksheet, README and physical-device checklist. The materials now state that saves are local-only and are not included in Android backup/device transfer; manual save export is the supported separate-backup path.
- Verified all seven edited documents on `main` no longer contain the obsolete backup claim. This is a documentation/policy consistency correction only; no Android source behavior changed and no CI/device test was run.
- Remaining owner action: confirm the live public policy pages have deployed the updated commits before entering their URLs in Play Console. Continue to review Play Billing purchase-history classification separately; Data Safety answers remain pending and must not be submitted from the worksheet as-is.


### Scrap Yard Simulator — release documentation guard hardening — December 17, 2026

- Added automated EN/ES privacy-policy assertions that require the Android backup opt-out disclosure and reject the previous statement that Android backup may include app data. This makes future backup-policy drift fail the existing release workflow's privacy-policy check.
- Corrected `play/RELEASE_CHECKLIST.md` version-name guidance: a blank manual input uses the `gradle.properties` default (currently `2.0`), while a `v*` tag derives the name from the tag. The previous `1.0.0` note did not match the workflow or project configuration.
- These are documentation and release-guard changes only. No CI was run and no build/test pass is claimed; GitHub Actions usage remains conserved.


## Bloomline PR #3 — failed-hydration regression coverage authored — December 17, 2026

- On `fix/gate-gameplay-until-progress-hydrated-stacked`, introduced a small `ProgressStore` contract and constructor injection while preserving the normal `GameViewModel(Application)` factory constructor.
- Added `GameViewModelHydrationTest` using a fake store that first throws a simulated DataStore read exception, verifies settings writes and background autosave are blocked, then allows retry and verifies the pre-existing currency/unlock values hydrate before later writes are permitted.
- Posted the follow-up on PR #3. Commit containing the new test: `cff7d76d0d0b7a3b17ab2455a377b61bc5954038`. The interface and ViewModel seam are in the preceding branch commits.
- This closes the requested regression-test authoring gap at source level only. Gradle/Robolectric/Android tests and build have not run; do not mark PR #3 validated or merge it until execution succeeds.


### Eldmere asset handoff recheck — December 17, 2026

- Searched the accessible conversation Library for the Eldmere 138-WebP archive and related item/character sprite pack. No matching Eldmere archive or individual asset set was returned. Unrelated OSRS skillcape reference sheets and other game's assets were excluded from consideration; they are not substitutes and were not imported.
- The Eldmere repository still lacks the expected `web/public/assets/items/` pack. Keep the sprite-presence gate blocked until the actual creator-supplied archive is available and its contents can be verified.


## Sand & Steel — Android automatic-backup privacy alignment — December 17, 2026

- Found a mismatch: Android manifest had `android:allowBackup=true` while the published/in-app policy said saves stay on-device unless the player explicitly creates a Google Drive backup. Android automatic backup could therefore contradict the intended manual-only backup contract.
- Changed `android/app/src/main/AndroidManifest.xml` to `android:allowBackup=false`. The manual, player-initiated Google Drive backup flow is unchanged.
- Updated `src/data/privacyPolicy.ts`, `docs/play/privacy-policy.md`, `docs/play/data-safety.md`, `docs/ANDROID_RELEASE.md`, and the hosted policy at `mindoblivion/game-privacy/sand-and-steel/index.html` to state automatic Android cloud backup is disabled. Avoid claiming device-to-device transfer is disabled without separate OEM/device verification.
- Added `src/services/androidBackupPolicy.test.ts` to guard the manifest/privacy-policy contract against regression.
- Main commits: manifest `e276ac6`; policy and docs `c190197`, `4fd49ed`, `35a3558`, `e7fdacd`, `d6ed8ed`, `02bd50a`, `2b0dec7`; regression test `34a4071`. Hosted policy commits `31fb2e0`, `c9dfe23`, `6a6cdc0`.
- Verification: fetched the committed manifest and policy copies after edits; the manifest now has `allowBackup=false` and each policy copy states automatic cloud backup is disabled. Tests/build and live Pages deployment verification have not yet run. No production signing material was touched.

- Updated Sand & Steel's physical acceptance checklist to test the manual Google Drive backup/restore flow separately and avoid claiming Android device-to-device transfer is disabled without OEM-specific verification (commit `941b4ea`).


## Hero's Trials — save integrity and lifecycle PR source review — December 17, 2026

- Re-reviewed PR #8 (fix/report-local-run-save-failures, head 36bf263). Confirmed the earlier corrupt-primary rotation defect is fixed: the current writeSave captures the prior primary through readStoredSave, so corrupt primary JSON cannot overwrite the valid recovery backup. Added a PR follow-up comment acknowledging this resolution.
- PR #8 still has a release-blocking partial-commit gap. completeLocalRun writes lifetime stats, run history and local profile progression separately. A crash/storage failure between those writes can leave the run only partly applied; the in-memory completion guard does not survive reload. Reiterated the requirement for a durable journal or idempotent atomic completion record and fault-injection tests at each persistence boundary, including simulated restart. PR remains unmerged.
- Source-reviewed PR #6 audio settings (78b143a) and PR #7 lifecycle handling (75a2efa). No source blocker found in the reviewed changes: malformed audio settings are normalized/clamped, and lifecycle handling deduplicates signals, avoids resuming while hidden, preserves deliberate pauses and removes listeners. Added review comments recording that full package tests/lint/build, browser playthrough and Android/device validation are still outstanding. Both remain unmerged.
- No GitHub Actions were run; monthly usage remains exhausted. No Play readiness claim is made.

- Bloomline PR #1 (title/gameplay music and SFX lifecycle, current patch) received source review. Music track cleanup, SFX generation cancellation/silencing, mute/background behavior and Activity lifecycle wiring appear internally coherent. No source blocker found; Gradle build/tests and physical-device audio/mix/lifecycle acceptance remain unrun. PR remains unmerged.


### Hero's Trials PR #8 — durable completion recovery requirements confirmed — December 17, 2026

- Inspected the exact PR head implementation in `completeLocalRun.js`, `saveSystem.js`, `localProfileRepository.js`, `runHistoryRepository.js`, `Game.jsx`, and `App.jsx`.
- Confirmed the three writes are separate: `recordRunStats()` increments lifetime totals in `heroTrials_save`; `addLocalRun()` writes `heroTrials_run_history`; and `persistLocalProfile()` later reloads and writes the save again. A component-local in-memory completion guard cannot recover after process death, and the app root currently has no pending-completion recovery hook.
- Added a detailed PR #8 follow-up comment (GitHub comment 7819206106) specifying a stable completion ID, durable pending journal, idempotent stats+profile application recorded in the primary save, history deduplication by the same ID, startup replay, and fault-injection/restart tests at each boundary. This explicitly avoids claiming cross-key localStorage atomicity.
- PR #8 remains blocked and unmerged. No code was changed because a partial journal without startup recovery and idempotent stage application would risk making duplicate rewards or lost history worse. No CI/build/test run was started.


## USA Commander — Android release configuration recheck — December 17, 2026

- Rechecked `PLAY.md`, `PRIVACY.md`, `STORE_LISTING.md`, `DEVICE-ACCEPTANCE.md`, `SIGNING-CUSTODY.md`, Gradle/Capacitor configuration, the Android manifest, Vite Android-mode aliases, Firebase native stub, and both Android workflows.
- Current recorded main validation is CI run `50012222978` on commit `cf3be2e8a5b72ac1f89ef842e45ac99df55df65c`: the documented run covers type-check, save migration/corruption tests, web build, Android-only offline sync, Firebase absence scan, Android unit tests, release lint, debug/release APK+AAB packaging, ephemeral signer verification, 16 KB checks and merged-manifest offline permission assertion. This is historical CI evidence, not a fresh run in this audit.
- Native release contract remains internally consistent in the inspected files: application ID `com.phatass.usacommander`, versionName `1.0`, versionCode `1`, minSdk 24, target/compile SDK 36, `allowBackup=false`, landscape orientation, and no declared app permissions. Android builds use `npm run android:sync` / Vite mode `android`, which aliases Firebase imports to `src/firebase/nativeStub.ts` and blanks the native Firebase config; web build remains separate.
- The latest documented CI artifacts use an ephemeral key and are explicitly NOT FOR PLAY. No production upload key/fingerprint is recorded; preserve the no-keys-before-upload-time constraint. The manual production candidate workflow is gated on all five owner-provided signing secrets and verifies the AAB/APK certificate before artifact upload; it does not publish automatically.
- Remaining gates: verify/confirm immutable application ID before first listing creation; production key custody and fingerprint at upload time; physically test the minified release build, save/lifecycle/offline behavior, controls, long-session performance, audio/effects and device layouts; verify the icon/feature-graphic exports in `usa-commander-store-assets.zip`; capture at least two genuine screenshots from the final release build; and complete accurate Play Console declarations. No new build, CI run, device test or signing action was performed during this recheck.


### Open pull-request dependency refresh — December 17, 2026

- ScrapRush PR #5 head `3898e3c0b8e7264419f0b50342d9244b4c5a9af8` and PR #6 head `8129e1e58d025c28f725151ec6551ea307cbd253` remain open against `main`. Both are GitHub-mergeable, but neither has current-head validation from this audit; do not merge based on mergeability alone.
- Bloomline PR #1 head `83c3087fdd49b608f63b8fdb1919061f1890db5c` remains open against `main`. PR #3 head `cff7d76d0d0b7a3b17ab2455a377b61bc5954038` is stacked on PR #1, not on `main`; merge order/dependency must be preserved. PR #3's new hydration regression test has its Robolectric and coroutine-test dependencies declared in the Gradle version catalog, and the current test calls methods present on the stacked branch. This is a source/configuration check only; no Gradle execution occurred.
- Eldmere PR #17 remains a draft against `main`; the missing creator-supplied sprite archive remains a separate content gate.
- Hero's Trials PR #6 is based on `recovery/base44-source-export`, PR #7 is stacked on PR #6, and PR #8 is based on `test/run-completion-service-integration`; preserve their dependency chain and do not merge PR #8 until durable completion recovery and restart fault-injection coverage are complete. All are currently open and GitHub reports them mergeable, which is not a substitute for validation.
- No CI workflows were dispatched and no physical-device tests were performed during this refresh. GitHub Actions monthly usage remains exhausted.


### ScrapRush PR #5 and #6 — focused source-review comments — December 17, 2026

- PR #5 current head `3898e3c0b8e7264419f0b50342d9244b4c5a9af8`: bounded storm-duration sanitization and NaN/±Infinity/finite-value migration-harness cases appear sound at source level. Added comment `7819254179`; current-head Android/harness execution and device regression remain required.
- PR #6 current head `8129e1e58d025c28f725151ec6551ea307cbd253`: settings drag is flushed before pointer reset when preferences are available; interrupted furnace hold is reset. Added comment `7819254949`; current-head Android validation and physical-device pause/resume checks remain required.
- Neither PR was approved or merged. No GitHub Actions were run.


### Scrap Yard Simulator — Android D2D backup guarantee verified and guarded — December 17, 2026

- Checked Android's current backup documentation after noticing that `android:allowBackup=false` alone does not guarantee device-to-device exclusion on some Android 12+ manufacturer builds.
- The actual Scrap Yard manifest references both modern and legacy backup rules. The modern `data_extraction_rules.xml` explicitly excludes the app-private root under both `<cloud-backup>` and `<device-transfer>`; the legacy `backup_rules.xml` also excludes the root. Therefore the existing EN/ES disclosure that app-private data is excluded from cloud backup and automatic device transfer is supported by the checked configuration; no policy wording change was needed.
- Hardened `play/check_privacy_policy.py` to parse the Android manifest and both XML rule files, require `allowBackup=false`, require both rule references, and require root exclusions for modern cloud backup, modern device transfer and legacy backup. Also added a Spanish-language assertion for the device-transfer disclosure and normalized whitespace when rejecting outdated absolute backup claims.
- Checker source changes committed on main: `6851b05`, `3202e74`, `a649739`. Files/config were re-fetched after commit for static inspection. The checker itself was not executed and no CI/build was run; do not mark the guard runtime-validated until local or CI execution is available.


### Eldmere PR #17 — sprite integration remains content-blocked — December 17, 2026

- Rechecked current draft head `89755ea4db354304362cbf061e7e31792c38e039`, including the sprite path registry, inventory/equipment/character-sheet integrations, Bounty Board creature portraits, responsive HUD changes, and new viewport smoke probes.
- No new source-code blocker was found in the focused review. However, the archive itself is still not in the PR/repository: `web/public/assets/items/` is absent, and `npm run test:sprite-assets` explicitly SKIPs on-disk file verification until the creator's 138-WebP archive is imported. The current checkout therefore continues to show emoji fallbacks instead of the intended user artwork.
- Added PR comment `7819310767`: keep draft/unmerged until the real archive is supplied/imported, the asset test reports PASS (not SKIP), and complete tests/build/browser smoke/performance plus landscape-phone touch/readability acceptance are verified.
- Attempted to verify the live English and Spanish Scrap Yard privacy Pages URLs through the public web fetch; both URLs were inaccessible to the verifier. This is inconclusive, not proof that Pages are down. Keep live deployment verification as an outstanding Play Console gate and verify directly in a normal browser before submitting either URL.


### Hero's Trials PR #8 — completion recovery review correction — December 17, 2026

- Re-fetched the exact PR #8 branch sources for completeLocalRun.js, saveSystem.js, localProfileRepository.js, runHistoryRepository.js, Game.jsx, and the integration test.
- Confirmed the blocking defect remains the three independent persistence writes: lifetime stats, run history, then derived profile. The UI guard is an in-memory Set, so it cannot prevent duplicate completion after process restart. No durable completion ID, journal replay, or cross-store recovery exists in the inspected code.
- Added PR #8 comments 7819345098 and 7819346742: the second explicitly corrects an initial false-positive about stale achievement counters. The profile is reloaded after stats are written, so the run/kill threshold concern was not a valid defect. Keep the review focused on multi-write partial completion and restart idempotency.
- No code change or CI run was made; a safe implementation must apply the same stable completion ID to idempotent stats/profile updates and deduplicated history, retain a durable pending record until all stages finish, and replay it during startup. Add injected failures after each persistence boundary and simulate a fresh module/app instance before considering merge.

### ScrapRush PR #5/#6 — patch-level confirmation — December 17, 2026

- Re-fetched exact PR patches. PR #5 changes only runBestStormTime sanitization to the existing finite-aware clampF helper and adds NaN, positive/negative infinity, and ordinary finite-value migration-harness cases; no source-level defect found in the patch.
- PR #6 flushes an interrupted settings-slider drag before clearing pointer state and resets the furnace hold timer on pause; its device checklist adds the matching interruption scenarios. Source-level behavior appears coherent; the documented prior CI run predates these PR heads and is not validation of these changes.
- Both PRs remain open/unmerged. Do not spend exhausted Actions quota; local harness/build execution or a future available runner and physical-device checks remain required.

### Bloomline PR #1/#3 — current-head source re-review — December 17, 2026

- Re-fetched the complete PR #1 audio lifecycle patches and PR #3 hydration patches. PR #1's music engine releases failed candidate AudioTracks; the SFX engine bounds concurrent voices, tracks active native tracks, silences them on mute/background, and uses a generation token to prevent stale queued sounds from starting after a lifecycle transition. GameViewModel stops/resumes music according to menu/gameplay/pause/terminal state and MainActivity forwards host lifecycle events. No new source blocker found in this focused review; Android tests/build and physical-device audio/lifecycle acceptance remain unexecuted.
- PR #3's ProgressStore injection retains the Application-only constructor used by Android's default ViewModel factory. Failed hydration keeps navigation gated and persistCurrentState refuses writes until successful hydration; NavGraph now displays a clear save-preservation warning and Retry button. The Robolectric test covers initial read failure, blocked writes, then successful retry with saved currency/unlock values intact. No Gradle/Robolectric execution or device validation has occurred.
- PR #1 and PR #3 remain open. Preserve dependency ordering: PR #3 is stacked on PR #1 and must not be merged independently onto main. No CI run was dispatched.

### Current-head GitHub Actions status recheck — December 17, 2026

- Checked workflow-run records for the exact current PR heads rather than relying on the earlier general note that runner startup had failed.
- **ScrapRush PR #5** head `3898e3c0b8e7264419f0b50342d9244b4c5a9af8`: Android build run [49745132100](https://github.com/mindoblivion/ScrapRush/actions/runs/49745132100) is completed with conclusion `failure`.
- **ScrapRush PR #6** head `8129e1e58d025c28f725151ec6551ea307cbd253`: Android build run [50012883286](https://github.com/mindoblivion/ScrapRush/actions/runs/50012883286) is completed with conclusion `failure`.
- **Bloomline PR #3** head `cff7d76d0d0b7a3b17ab2455a377b61bc5954038`: Android CI run [50122768047](https://github.com/mindoblivion/Bloomline/actions/runs/50122768047) is completed with conclusion `failure`.
- The workflow job records exist, but the Actions log artifacts for all three jobs returned BlobNotFound. Therefore the exact failure causes cannot currently be distinguished between runner/quota/setup failure and source/test failure. Do not repeat the earlier claim that these exact runs merely failed before runner steps; the available metadata only proves that each run concluded `failure`.
- No reruns were started and no Actions quota was consumed by this audit. Keep all three PRs unmerged until the failure cause is recovered and the relevant current-head checks pass. ScrapRush PRs #5/#6 remain source-reviewed but unvalidated; Bloomline PR #3 remains stacked on PR #1 and must preserve that dependency.


### USA Commander — explicit Android backup and transfer exclusions — December 17, 2026

- During the priority-4 release audit, found that the privacy wording and release notes treated `android:allowBackup="false"` as sufficient proof that app data could not move to another device. Android's current guidance warns that D2D behavior can vary by manufacturer on Android 12+; the manifest flag alone is not a universal D2D guarantee.
- Added explicit manifest references to `@xml/backup_rules` and `@xml/data_extraction_rules`, retaining `allowBackup=false`. Legacy rules exclude file, database, shared-preference, external and root domains. Android 12+ rules exclude all listed app-data domains in both cloud-backup and device-transfer sections.
- Added `scripts/test-backup-policy.cjs` and included it in `npm test`. It asserts the manifest references both rules and that all legacy/modern backup domains are excluded. The test has been authored but **not executed**; no Actions rerun was started.
- Updated `PLAY.md`, `PRIVACY.md`, and `DEVICE-ACCEPTANCE.md` to describe the explicit controls and require physical-device verification, including the primary Samsung device. Updated hosted policy at `mindoblivion/game-privacy/usa-commander/index.html` in commit `c91ab0eaaed0c265fd21eabf6c74648f123b1bb5`.
- USA Commander main commits: manifest `b8b0c03`, legacy rules `47d9eda`, modern rules `f5d35b7`, regression test `a8a5576`, test-script wiring `a50e0d5`, release docs `9602239` / `234752f` / `94a09b0`. Hosted privacy commit: `c91ab0e`.
- Source audit also reconfirmed the Android-only Vite mode aliases Firebase app/auth/firestore imports to the inert stub, removes Firebase project configuration from the Android build, and the current manifest declares no INTERNET permission. The current privacy-policy statement that the Android build is offline is consistent with those source/configuration facts. No new gameplay/audio source blocker was found in the focused review.
- Remaining gates: run the new backup regression test and full current-main checks when runner capacity is available; inspect the merged release manifest; test D2D behavior on actual OEM devices; confirm hosted Pages deployment; capture genuine release-build screenshots; perform physical-device acceptance; confirm upload-key custody and complete Play Console declarations. No production signing key created and no PR/merge action taken.


- USA Commander follow-up commit verification: privacy wording finalized in `5cd2401` (main blob subsequently re-fetched as `c34d38a`); device acceptance now explicitly marks the older CI run as pre-hardening and adds merged-manifest/OEM D2D checks (`100eec5`, blob `ba5ef4b`); `PLAY.md` now marks the old CI result as historical baseline only (`500e730`). The hosted policy HTML was re-fetched after update and contains the new December 17 date and device-transfer caveat. A public URL fetch attempt was inaccessible to this verifier, so deployment is still unconfirmed.


### Sand & Steel — explicit Android backup and transfer exclusions — December 17, 2026

- Found the same Android 12+ device-transfer ambiguity previously corrected in USA Commander: Sand & Steel had `allowBackup=false` but no explicit legacy or modern backup-rule resources. Its documentation cautioned against claiming device-transfer exclusion without checking OEM behavior.
- Added manifest references to `@xml/backup_rules` and `@xml/data_extraction_rules`, retained `allowBackup=false`, and created legacy exclusions for file/database/shared-preference/external/root domains plus Android 12+ cloud-backup and device-transfer exclusions for the supported app-data domains.
- Extended `src/services/androidBackupPolicy.test.ts` to assert manifest wiring, legacy exclusions, Android 12+ cloud/device-transfer exclusions, and the existing user-initiated Google Drive backup distinction. Corrected an initial escaped-newline formatting issue before the final test file was committed; re-fetched source now contains real line breaks and no literal escaped-newline sequences.
- Updated the in-app policy, repository privacy policy, Android release guide, device-acceptance checklist and hosted `mindoblivion/game-privacy/sand-and-steel/index.html` disclosure. Manual Google Drive backup remains user-directed and available.
- Key commits: manifest `90958e0`; legacy rules `683e689`; modern rules `4b39188`; regression test `ed1af71` (latest test-file blob `13a864c`); release guide `e939466`; device acceptance `19ffffe`; in-app policy `551d480`; hosted policy `25c9654`.
- Source files were re-fetched and checked for manifest wiring, rule resources, test assertions and policy wording. No test suite or Android build was executed; the previous green rehearsal run predates these changes and is not current-head validation.
- Remaining gates: run Bun tests/typecheck/build when runner capacity is available; inspect the merged release manifest; verify OEM behavior on real Android devices; confirm hosted Pages deployment; review the exact Google Drive Data Safety classification and final Android auth behavior; complete device acceptance, production upload-key custody and Play Console declarations. No production signing material was generated or changed.


- Android rule schema cross-check: verified the legacy and Android 12+ domain lists against the current Android Developers Auto Backup documentation. The configured domain set (`file`, `database`, `sharedpref`, `external`, `root`, and the corresponding `device_*` domains supported by the Android 12+ schema) matches the documented schema. The Android guide also explains that Android 12+ requires both the modern extraction rules and a separate legacy rule file for Android 11 and lower. Reference: https://developer.android.com/identity/data/autobackup. This is a source/schema review, not a merged-manifest or OEM device test.


## Cross-game Google Play asset audit — repository inventory, December 17, 2026

This is a source-tree inventory, not an assertion that any art has been approved or that screenshots are genuine captures. Only media explicitly identified as gameplay captures is treated as screenshot evidence.

| Game | Present in tracked tree | Still missing / owner-side gate |
|---|---|---|
| Scrap Yard Simulator | Play asset folder contains a 512×512 icon, 1024×500 feature graphic, key art, and seven 1920×1080 candidate images. Android launcher mipmaps exist. | Confirm which of the seven images are genuine final-build gameplay captures; replace any marketing render/mockup. Capture final signed-build screenshots if needed. Check current listing package against live Console before upload. |
| ScrapRush | 512×512 store icon and Android launcher icon exist. Store package documents a Canva feature graphic export and eight real phone screenshots still required. Several ZIP asset archives are tracked at repo root; promo art/trailer references in the package need archive-to-tree reconciliation. | Export/commit the final 1024×500 feature graphic; produce eight genuine landscape phone captures from the v1.3.10 candidate; reconcile archived promo/trailer assets and verify no marketing art is misrepresented as gameplay. |
| Eldmere: The Ninth Oath | 512×512 store icon, 1024×500 feature graphic, four 1280×720 screenshot files, PWA icons and Android launcher icon exist. | Re-capture screenshots on a real device to correct emoji glyph rendering and ensure they match the final signed build. The separate 138-WebP user-made sprite archive remains absent from the accessible repository tree; this blocks the planned sprite integration, not the current store icon. |
| USA Commander | Android launcher mipmaps and game art/model directories exist. A `usa-commander-store-assets.zip` archive is tracked at repo root. | Inspect/extract the archive and verify its icon/feature graphic dimensions and contents; confirm final 512×512 icon and 1024×500 feature graphic are available as individual files. Capture genuine final-build phone screenshots. |
| Sand & Steel | 512×512 app icon and web/PWA icons exist. Seven music files are tracked under `public/music`. | Feature graphic is described as a Canva file outside the repository; place/export the approved 1024×500 image into a tracked release-assets location. Capture 4–8 genuine screenshots from the final Colosseum-scope Android build. |
| Bloomline | Android launcher icons and in-game biome/valley artwork exist; two staged asset ZIPs are tracked. | No Play listing artwork or genuine device screenshots are tracked in `store-assets/`. Export a separate 512×512 Play icon and 1024×500 feature graphic; capture 2–8 genuine phone screenshots. Clear commercial redistribution rights for biome/valley and launcher artwork before submission; see `LICENSES.md`. |
| Hero's Trials | Four original GLB props and two promotional key-art images exist. The 1024×500 promo art is explicitly labelled as promo/not gameplay. | Main has no standalone game source or Android wrapper. Recover/decouple the full game first. Then create a clean 512×512 Play icon and 1024×500 feature graphic without promo watermark, capture genuine gameplay screenshots, and complete the license ledger. |

### Asset handling notes

- Do not generate or substitute fake gameplay screenshots. Screenshots must come from the final candidate build on a physical device.
- Do not treat an Android launcher mipmap as proof that a compliant Play Store 512×512 listing icon has been exported; validate the standalone listing file and its dimensions/alpha/size separately.
- Do not treat ZIP archives as submission-ready assets until their contents, dimensions, provenance and individual exported files have been inspected.
- ScrapRush's two current-head Android build workflows still show completed failures, but the job-log download endpoint returns GitHub `BlobNotFound`; the exact failure cause is therefore unresolved. Do not call this a source failure or a runner/quota failure without the logs. No rerun was launched.


### Latest continuation recheck — December 17, 2026

- **Hero's Trials PR #8:** re-fetched `completeLocalRun.js`, `saveSystem.js`, `localProfileRepository.js`, `runHistoryRepository.js`, `Game.jsx`, and the integration test. Confirmed the partial-write/restart issue remains: statistics, history and profile progression are independent writes; the duplicate-completion Set is in-memory only. Keep PR #8 unmerged until a durable completion journal/atomic progression record and restart fault-injection tests exist.
- **ScrapRush PR #5 / #6:** re-fetched both current-head workflow job records. Both runs remain completed with `failure` (run IDs 49745132100 and 50012883286). The GitHub job-log endpoint again returns `BlobNotFound` for both job IDs, so the root cause remains unknown. Do not infer source failure or runner/quota failure; do not merge or rerun blindly.
- **Cross-game store-art inventory:** verified tracked directory contents and read the current ScrapRush, Bloomline, Eldmere, Sand & Steel, USA Commander and Hero's Trials store-art instructions. Added the asset matrix above. This identifies concrete export/capture/licensing gaps and archive-inspection tasks without mislabelling promo art as gameplay.
- No PRs merged and no CI workflows started during this continuation. No production signing credentials created.


### Original 16-bit music coverage audit — December 17, 2026

Source inspection of the current default branches and the active Hero's Trials recovery branch:

- **Scrap Yard Simulator:** `web/src/sim/audio.ts` synthesizes separate original square-wave title and gameplay motifs with triangle bass, plus a quieter procedural ambience bed. Source presence confirmed; device mix/transition acceptance remains on the device checklist.
- **ScrapRush:** `app/src/main/assets/audio/` contains `music_title_theme.ogg`, five battle tracks, ambience and a broad SFX set. Its license ledger attributes the audio to original synthesis. Track-mix and lifecycle acceptance remain device gates.
- **Eldmere:** `web/src/audio.ts` contains procedural music synthesis and an extensive procedural SFX engine; `web/public/audio/voice/` contains NPC voice lines. Confirmed distinct title and gameplay routing in source: `StartupScreen.tsx` starts `TitleTheme`, while `App.tsx` starts `FirstSteps`; the HUD selects zone motifs. No standalone music files are required for a synthesized implementation. Device mix remains pending.
- **USA Commander:** `src/audio/soundEngine.ts` explicitly implements original 16-bit-style title and gameplay motifs using square-wave lead and triangle bass at a deliberately low music gain; SFX are procedural.
- **Sand & Steel:** `src/audio/musicEngine.ts` synthesizes distinct title, arena-combat and boss 16-bit arrangements; `public/music/` also contains licensed stingers and other authored audio. The in-game mix defaults music below the effects bus. Verify the final device mix and lifecycle transitions.
- **Bloomline:** `app/src/main/java/com/example/audio/ChiptuneMusicEngine.kt` contains distinct original title/gameplay PCM loops with low music gain; `SoundEngine.kt` handles effects. Device audio acceptance remains pending.
- **Hero's Trials:** the recovered-source PR contains a title/gameplay music and SFX implementation, but the default branch still has no game source or Android wrapper. Treat music as not yet integrated into a release candidate until the source recovery and standalone rebuild are completed.

No new audio source blocker was found in the inspected current implementations for the six projects with usable source. This is a code-presence audit, not proof of perceived sound quality, correct routing, balanced loudness or device playback.

### Portfolio continuation refresh — December 17, 2026

- Reconciled the live open-PR inventory against GitHub: Eldmere PR #17 is open (draft) for sprite integration/mobile-landscape HUD. Corrected the board's stale “no open PRs” statement and aligned the priority table with the established portfolio order: Eldmere #3, USA Commander #4.
- Re-reviewed Bloomline PR #3's current source. The DataStore failure path is now explicit: navigation remains gated, the player sees a save-preservation warning and Retry button, and the ViewModel allows retry without persisting defaults. The Robolectric test covers failed hydration, blocked writes and successful retry. This resolves the previously documented source-level gap, but the test/build remain unexecuted and PR #3 remains stacked on PR #1.
- Rechecked current Actions job metadata for ScrapRush PR #5/#6 and Bloomline PR #3. Jobs are marked failed, but job-step lists are empty and downloadable logs remain unavailable; exact causes cannot be established. No reruns were triggered.
- No source PRs were merged, no CI workflows were started, and no production signing credentials were created during this refresh.

### Current-head workflow and archive inventory — December 17, 2026 (late review)

- **Eldmere PR #17** head `89755ea4db354304362cbf061e7e31792c38e039` has a successful current-head CI run (`50014107295`): production build, full test suite, Chromium smoke test and performance test all passed. This does not close the sprite-source gap: the 138-WebP pack is still absent from the checkout, so the sprite file-existence test explicitly skips. PR remains draft; do not merge until the owned archive is supplied and the actual files are imported/verified.
- **Bloomline PR #1** current head `83c3087fdd49b608f63b8fdb1919061f1890db5c` and stacked PR #3 head `cff7d76d0d0b7a3b17ab2455a377b61bc5954038` both have failed Android CI runs. The #3 run's job metadata is present but the step list/log payload is empty; root cause remains unknown. PR #3 has a reviewed source-level retry path, but no passing Gradle/Robolectric evidence. Preserve merge order #1 then #3.
- **Hero's Trials PR #6/#7/#8 and source-recovery PR #1:** current heads have no associated workflow runs returned by the commit-workflow lookup. Treat validation as absent, not passing. PR #8 still lacks durable run-ID idempotency across reloads and an atomic stats/profile write plus separately deduplicated history write; its in-memory completion guard cannot protect a restart.
- **ScrapRush PR #5/#6:** current heads remain the same and their most recent workflow jobs are failed with empty step lists/unavailable logs. Source patches were re-reviewed: #5 clamps non-finite/corrupt storm-best-time values to 30 days; #6 flushes an interrupted settings drag and clears a held furnace confirmation on pause. Source intent looks reasonable, but failed/opaque CI means neither is merge-cleared.
- **Uninspected repository archives identified for asset reconciliation:** ScrapRush has `scraprush-store-assets.zip` plus several source/mesh/placement archives at repository root; USA Commander has `usa-commander-store-assets.zip` and `assets/cc0-staged-2026-12-13.zip`; Bloomline has `assets/cc0-staged-2026-12-13.zip` and `assets/blender-staged-2026-12-13.zip`; Hero's Trials has similarly named Blender/CC0 staged archives. Git tree metadata confirms these files exist, but their contents, dimensions, licenses and gameplay-vs-promo status have not yet been inspected. Do not count them as imported or submission-ready assets.
- No source PRs merged and no workflows launched during this review. Production signing credentials remain untouched.

### ZIP archive contents inspected — December 17, 2026

The repository ZIPs were read through their Git blobs and their central directories enumerated. This confirms exact contents and uncompressed sizes, but does not count as importing assets or visually inspecting artwork.

- **ScrapRush `scraprush-store-assets.zip`** contains a README, a 1024×500 feature graphic, three Figma-named 1920×1080 screenshots (`screenshot-1-storm.png`, `screenshot-2-heroes.png`, `screenshot-3-build.png`) and one large hero-lineup promo render. The three screenshot filenames do not prove they are genuine captures from the final build; treat them as concept/design exports until visually verified. The project asset README documents original game art/audio and the audio implementation; `docs/LICENSE-LEDGER.md` records the shipped CC0 prop sources and project-owned assets. Eight genuine final-build phone captures remain the safe store target.
- **USA Commander `usa-commander-store-assets.zip`** contains a README, one 1024×500 feature graphic and three 1920×1080 Figma-named screenshots. These are candidate listing exports, not yet verified as genuine gameplay captures or final-build screenshots. The repository license ledger separately records project-owned original models/art/audio and verified CC0 Kenney props; still inspect the archive README/artwork and capture genuine device screenshots before upload.
- **Bloomline `assets/blender-staged-2026-12-13.zip`** contains six original-v2 GLB placement models, six matching PNG sprites, a README and a license ledger (23 ZIP entries total). **Bloomline `assets/cc0-staged-2026-12-13.zip`** contains Quaternius nature GLBs, KayKit restaurant/city GLBs, Kenney nature/food/furniture models, Poly Haven/AmbientCG textures, Game Icons SVGs and accompanying license files (108 entries). These are staged placement/environment packs, not integrated gameplay assets. The separate `LICENSES.md` still flags the shipped biome/valley images and launcher artwork as unknown provenance; staged CC0 assets do not clear those existing files. Store-assets README confirms no compliant Play listing art or genuine device screenshots are tracked.
- **Hero's Trials `assets/blender-staged-2026-12-13.zip`** contains six original-v2 GLB environment props plus README/license ledger (11 entries). **`assets/cc0-staged-2026-12-13.zip`** contains KayKit dungeon models, Kenney modular dungeon/tower-defense/furniture/food models, AmbientCG ground textures and Game Icons SVGs with license texts (69 entries). These are staged assets and not integrated; the four earlier original GLB props remain separately listed as owned but unwired. Hero's Trials still lacks its standalone game source/Android wrapper on main and is not a release candidate.
- **Commercial-use caution:** archive filenames and staged directories are not sufficient license proof. The Bloomline and Hero's Trials archives include third-party packs with accompanying license files, but exact per-pack terms/notice obligations still need a content-level review before integration. Existing Bloomline unknown-provenance biome/launcher art remains a hard commercial release blocker.
- The staged archive contents are now recorded in this board; no archive was extracted into the game tree, no artwork was promoted to Play listing assets, and no unverified assets were declared cleared.

- **Hero's Trials PR #8 review follow-up:** posted a concrete durable-idempotency acceptance checklist to PR #8 (comment 7828808752): stable run ID, durable pending journal, one progression write with completion ID, history dedupe by the same ID, startup recovery, and fault-injection/reload tests at every persistence boundary. PR remains unapproved and unmerged.


### Hero's Trials original Base44 source — TypeScript check failure, December 18, 2026

- Re-ran the original Base44 app's configured `npm run typecheck` after the lint cleanup and production build check. The command exits non-zero. The output contains extensive diagnostics from Three.js declaration files and checked JavaScript/JSX, including React component-prop inference errors; it also identifies a concrete `Game.jsx` / `GameCanvas` contract mismatch: the caller omits required `coopPlayerPositions`.
- This is a separate validation result from the successful `npm run lint` and `npm run build`. Do not describe the original app as typecheck-clean, and do not disable `checkJs` merely to silence the report. First isolate declaration/toolchain noise from actionable application errors, then fix the component contract and rerun the check.
- The source-recovery PR is an offline migration, not a direct mirror of this Base44 app. Preserve the offline-save and single-player design while reconciling newer live-source gameplay changes deliberately; do not wholesale-copy either version.
- No source changes were made to the Base44 app in this check, no PR was merged, and no production signing credentials were used.

### Additional Base44 inventory sweep — December 18, 2026

A full Base44 account inventory found five apps. Four are additional to the previously audited Hero's Trials source:

- **Eldmere RPG** (6b1a2f6a1f9fd2cdf6e3a3c1): a separate, substantial 2D top-down canvas MMORPG prototype, not the same codebase as the repository's 3D Android game. It contains a distinct game engine (src/game/actions.js, world.js, state.js, render.js, save.js, nemesis.js, techniques.js) and large data files: zones.json ~248 KB, items.json ~56 KB, config.json ~26 KB, plus dialogue data. Two lint defects in Unicode-name sanitizers were fixed by removing unnecessary escaping of a hyphen at the end of the character class. Base44 sandbox npm run lint and npm run build now pass; checkpoint 6b24e6b8f63b71b12274d29d. However, the Base44 app status endpoint still reports error after the successful local build, so platform preview/build health is not yet cleared. Do not overwrite or merge this 2D prototype into the 3D Android game: first compare mechanics/content and selectively migrate valuable data or systems with an explicit schema adapter.
- **USA Commander (Copy)** (6ae6bed8f2dd759bf8db0fa3): older/incomplete duplicate of USA Commander. Its configured npm run lint (tsc --noEmit) and npm run build pass. Its tree is materially smaller than the active USA Commander app (for example, only a single vehicle model appears in the visible tree, while the active app contains the expanded vehicle roster, procedural graphics standard, device acceptance and signing-custody documentation). Treat as an archival/alternate snapshot, not the release source; no files were copied over the active repository.
- **Frequency Z3R0** (6aa896808963e897bf513ee0): now tracked in [mindoblivion/Frequency-Z3R0](https://github.com/mindoblivion/Frequency-Z3R0). Imported 273 tracked project files; the live Base44 app remains ready and separate from the GitHub copy. Added original procedural title/exploration chiptune music, a smoke test, asset inventory and release checklist. Base44 sandbox clean `npm ci`, music smoke, lint, production build and `npm audit --audit-level=low` all pass (zero known advisories after dependency refresh). Runtime still references externally hosted title art, intro video, player and Warden GLBs; the 66 MB generated `buildtmp/` folder is excluded pending asset/runtime dependency review. No Android wrapper, standalone backend/auth migration, full gameplay regression suite, device acceptance, production signing or Play Console work is complete.
- **USA Commander** (6ae64845eb08a4d763b47e3) remains the active Base44 app matching the current repository. Its source tree includes the Android/Play documentation and full vehicle roster. No new app edits were needed during this inventory.

**Hero's Trials correction:** the stale coopPlayerPositions prop declaration was removed from the original Base44 GameCanvas because no implementation consumed it and the caller did not provide it. Lint and production build pass after that change; the configured whole-project TypeScript check still fails with hundreds of unrelated JS/JSX and declaration diagnostics. The earlier note's wording that this specific prop mismatch remained should be read as describing the pre-fix diagnostic; it is now resolved. No production keys were used and no Base44 source was bulk-copied into a different game.

### Frequency Z3R0 standalone repository established — December 18, 2026

- Created public repository [mindoblivion/Frequency-Z3R0](https://github.com/mindoblivion/Frequency-Z3R0) after the owner created the empty repository.
- Imported 273 tracked project files from Base44 app `6aa896808963e897bf513ee0`, including the game source, UI, data, package manifest/lockfile, Base44 entity/function definitions, and the previously verified ESLint configuration. The repository tree contains 272 `src/` entries including directory entries, with no `buildtmp/` artifacts.
- Excluded the 54-file, approximately 66.3 MB `buildtmp/` generated/intermediate model-generation directory from the initial import. It remains preserved in Base44 and should be selectively regenerated or promoted only after runtime dependency review.
- Updated the repository README and Base44 config project name, and added `docs/RELEASE-READINESS.md` plus a manual `.github/workflows/quality.yml`. The workflow is manual-only while Actions usage is constrained; it has not been run.
- Source baseline remains lint/build passing in the Base44 sandbox (December 18). This is not yet a clean-clone GitHub validation.
- `GameSave` create/read/update/delete RLS is owner-scoped by `created_by_id`.
- No Android wrapper, Android package identity, Play release pipeline, physical-device evidence, production signing, or Play Console declaration has been completed. Frequency Z3R0 is a newly tracked development project, not an upload candidate.
- GitHub and Base44 remain separate working copies; repository edits do not automatically publish to the Base44 app. Future work should target the new repository and mirror/publish to Base44 deliberately when a live preview update is required.

### Portfolio pull-request inventory recheck — December 18, 2026 (after Frequency Z3R0 import)

- Confirmed current open PRs through GitHub API: ScrapRush #5/#6; Bloomline #1/#3 (PR #3 stacked on #1); Eldmere #17 draft; Hero's Trials #1 and #4–#8 (multiple stacked base branches). Sand & Steel, USA Commander, and Scrap Yard Simulator have no open PRs at this recheck.
- Existing merge/validation rules remain unchanged: do not merge ScrapRush or Bloomline PRs with failed/opaque CI; do not merge Hero's Trials stacked changes before the source-recovery and durable run-completion/idempotency work is reconciled; do not merge Eldmere #17 until the missing owned 138-WebP sprite archive is supplied and actually imported/verified.
- No production signing credentials were created. No new physical-device testing or Play Console declarations were performed.


## New repository onboarding — Frequency Z3R0 (December 18, 2026)

- Repository: [mindoblivion/Frequency-Z3R0](https://github.com/mindoblivion/Frequency-Z3R0).
- Imported 273 tracked project files from the active Base44 source tree. Generated `buildtmp/` outputs were deliberately excluded (approximately 66 MB); source generators and required runtime assets need separate review before Android packaging.
- Base44 sandbox clean lockfile install, music smoke, lint and production web build passed. `npm audit --audit-level=low` reports zero vulnerabilities after safe dependency cleanup and React Router 7.18.8 upgrade. GameSave create/read/update/delete rules are owner-scoped to the platform-stamped `created_by_id`.
- Added original procedural 16-bit-style title and exploration tracks, controlled by Music/Master settings, held back under the intro cinematic and ducked during combat. Local save fallback remains available if Base44 auth checks fail; autosave includes mutable position/survival state, writes local recovery before network calls, and best-effort flushes on background/pagehide. No dedicated combat/boss music variation yet.
- Added `docs/RELEASE-READINESS.md` and a manually dispatched GitHub Actions quality workflow. It has not been run; do not call repository CI green based on the Base44 sandbox result.
- The repository is a separate copy; it does not automatically sync changes to the Base44 app. Keep deployment/mirroring explicit.
- Release blockers: prove a clean clone installs with `npm ci`; run lint/build in the repository; establish required generated/runtime assets; review Base44 SDK/backend coupling and auth/save behavior; add gameplay/save regression tests; choose and implement Android packaging; then perform physical-device and Play Console gates. No signing keys are needed during this phase.


**Frequency Z3R0 dependency/security refresh (Dec 18):** Removed unused `react-quill-new` and `zod` dependencies, applied compatible lockfile security updates, and upgraded the declarative SPA routing dependency to React Router 7.18.8. Clean `npm ci`, music smoke, lint and production build passed in the Base44 sandbox; `npm audit --audit-level=low` now reports zero vulnerabilities. GitHub Actions remains manual and has not been run on the imported repository. The dependency refresh is in `mindoblivion/Frequency-Z3R0` main; a physical Android install and browser route-flow test remain outstanding.


### Base44 sandbox verification refresh — December 18, 2026 (late pass)

- **Eldmere RPG Base44 app** (6b1a2f6a1f9fd2cdf6e3a3c1): fresh npm run lint and npm run build both exit 0. Checkpoint 6b2517001c36c166bab8098b saved. The Base44 app-status endpoint still reports error for the same source version after the successful local Vite build; the preview endpoint does return a live sandbox URL. Treat this as an unresolved platform/editor preview-health discrepancy, not as a source build failure or a fully healthy preview. No test script is configured. Do not merge this separate 2D Base44 prototype into the 3D Android repository.
- **USA Commander active Base44 app** (6ae64845eb08a4d763b47e3e): fresh npm run lint (configured as tsc --noEmit) and npm run build both pass. Checkpoint 6b2517effa7402fedad7f6c6 saved. This confirms the Base44 working copy's current typecheck/build, not physical-device or Play readiness.
- **Hero's Trials original Base44 app** (6a6e568f57eb4d23d5c00606): fresh npm run lint and npm run build both pass. Checkpoint 6b2517fdf87900a02143968e saved. Its package has no test script, so no test suite was run here. This does not replace validation of the separate GitHub offline-recovery PR stack.
- **USA Commander (Copy)** (6ae6bed8f2dd759bf8db0fa3): legacy duplicate also passes its configured TypeScript lint and production build, but its smaller tree and older asset/gameplay state remain reasons not to treat it as the release source or copy it over the active app.
- No GitHub PR was merged in this pass. ScrapRush, Bloomline and Hero's Trials PR stacks still need executable repository-level validation; Eldmere PR #17 still needs the original 138-WebP archive; physical-device, production-signing and Play Console gates remain separate. No production keys were accessed or created.


### USA Commander Base44 test and Android packaging probe — December 18, 2026

- The active USA Commander Base44 sandbox ran its configured Node regression suite: 33 tests passed, 0 failed. The previously recorded TypeScript lint and production web build also pass.
- Android-mode Vite production build and Capacitor asset/plugin sync both passed. The Gradle wrapper initially lacked its executable bit; restored it and saved checkpoint 6b25185a7d00c510f411732e. The actual Gradle assembleDebug step could not start because this Base44 sandbox has no Java/JDK installed (JAVA_HOME unset and no java executable). Do not call this an Android APK build or a passing Android compile.
- Follow-up environment requirement: run the Gradle build on a runner with JDK 17+ and Android SDK configured. No signing keys were involved.


### USA Commander dependency-security remediation — December 18, 2026

- Found eight dependency advisories in the active USA Commander Base44 source: two critical, five high and one moderate. Applied the non-breaking npm audit fix updates, then pinned safe transitive versions using package overrides: Vite 6.4.6, @grpc/grpc-js 1.14.7 and tar 8.1.9. No Firebase major upgrade was forced.
- Re-ran all 33 regression tests, TypeScript lint, production web build, Android-mode web build, Capacitor sync and npm audit. All pass; npm audit now reports **zero vulnerabilities**.
- Mirrored package.json and package-lock.json to GitHub PR [#16](https://github.com/mindoblivion/USA-Commander/pull/16) on branch fix/dependency-security-2026-12. PR is draft and intentionally unmerged pending Android Gradle compile on a runner with JDK and Android SDK. The Base44 sandbox has no Java executable, so assembleDebug could not start there.


### Hero's Trials original Base44 app dependency security refresh — December 18, 2026

- The original Hero's Trials Base44 app audit found 31 advisories, including critical Windows command-injection exposure in cross-spawn and high-severity XSS, ReDoS, and parser issues across its dependency tree. Applied the compatible npm audit fix updates, removed unused react-quill and zod packages after source search confirmed neither was imported, and upgraded React Router DOM from v6 to patched v7.18.8 (the existing BrowserRouter/Route/Link APIs remain available).
- Final verification: npm run lint passed, npm run build passed, npm audit --audit-level=low reports **zero vulnerabilities**, and dependency inspection confirms react-router-dom 7.18.8 with unused quill/zod removed. Saved Base44 checkpoint 6b2518e9e71fed6159a570ee.
- No dedicated test script exists in this Base44 app, and no browser gameplay/login smoke or whole-project typecheck pass is claimed. The known TypeScript/JSX diagnostic backlog remains a separate issue. This is the live Base44 source, not the separate GitHub offline-recovery branch; no files were copied between them.


### Eldmere RPG Base44 app dependency security refresh — December 18, 2026

- The separate 2D Eldmere Base44 prototype initially reported 12 dependency advisories (including 2 critical and 7 high). Applied compatible npm audit fixes, updated the compatible transitive toolchain, and removed react-quill-new after a full source search confirmed it was not imported anywhere.
- Final verification: npm run lint passed, npm run build passed, and npm audit --audit-level=low reports **zero vulnerabilities**. Checkpoint 6b251918c8f7395212193b68 saved.
- The Base44 app-status endpoint continues to report error even though the fresh Vite build and lint both pass; its screenshot/version changed after the dependency refresh. This preview/platform error remains unresolved and must not be called fixed. No runtime browser test or physical-device test was performed. Keep this 2D prototype separate from the 3D Android Eldmere repository.


### Frequency Z3R0 and portfolio Base44 status recheck — December 18, 2026

- Frequency Z3R0 was rechecked in its live Base44 sandbox: npm audit reports zero vulnerabilities; both music and save-recovery smoke suites pass; lint and production build pass. Its Base44 app status is ready. This remains web-source validation only; the GitHub repository's manual quality workflow has not run and Android packaging/device/store gates are still open.
- USA Commander and Hero's Trials original Base44 apps both report ready after their latest verified edits. Eldmere's separate 2D Base44 app continues to report error despite lint/build success; keep the preview issue open.


### Remaining external-input and environment blockers reconfirmed — December 18, 2026

- Repeated Library search for the original Eldmere 138-WebP sprite archive returned no matching ZIP. The repository's asset integration cannot be completed faithfully without the creator's original archive; do not substitute generated or guessed files.
- USA Commander PR #16 remains intentionally draft until a JDK/Android-SDK runner completes Gradle assembleDebug. The active Base44 sandbox itself has no Java executable. No production signing credentials are required for this step.
- The remaining physical-device acceptance and Play Console tasks cannot be truthfully marked complete from source-only tooling. Preserve them as explicit release gates.


### Repository PR queue re-audit — December 18, 2026 (continued)

- **ScrapRush #5 and #6:** checked the current head commits against GitHub Actions. Both associated Android workflow runs ended in `failure` with `runner_id: 0`, an empty runner name and zero executed steps. This is a runner/Actions capacity failure before compilation, not a source-code test failure. The GitHub log endpoint returns BlobNotFound because no job logs were produced. Do not retry automatically while the monthly Actions allocation is exhausted; keep both PRs open and unmerged.
- **Bloomline #1 and #3:** the current PR head commits have no associated pull-request workflow runs. Both patches remain unvalidated by Android CI; PR #3 is stacked on PR #1 and must be validated in order. Keep both open.
- **Hero's Trials #4–#8:** #4 (run-completion idempotency) currently reports `mergeable: false`; resolve its merge conflict before considering the stacked integration test (#5). #6 (audio settings) -> #7 (lifecycle) are stacked in order; #8 adds recoverable quota behavior and failure reporting. These PRs contain substantive tests and safeguards, but no current-head repository-level green CI evidence was found. Keep the chain open. PR #1 remains the original-source recovery PR and is still draft.
- **USA Commander #16:** still draft. Its dependency patch passed all available Base44 sandbox checks, but the GitHub PR is not independently validated and the Android Gradle compile remains blocked by missing JDK/SDK in that sandbox.
- No PR was merged in this pass. The new evidence distinguishes runner unavailability from code failures and records the Hero's Trials merge conflict instead of treating mergeability as assumed.


### USA Commander CI rate-limit remediation — December 18, 2026 (continued)

- Inspected the latest main-branch CI job logs (run 50285713392). Type-check, save-migration/corruption tests, web production build, Android offline asset sync, Firebase-absence check and ephemeral CI-only key creation all passed. The Gradle verification step failed resolving `org.hamcrest:hamcrest-library:1.3` from Maven Central with HTTP 429 Too Many Requests; no source compile failure was reported before dependency resolution stopped.
- Added a narrow retry to `.github/workflows/ci.yml` on branch `ci/retry-gradle-on-maven-rate-limit`: cap Gradle workers at 2 and retry up to 3 attempts only when the failure log explicitly contains HTTP 429 / Too Many Requests. Other failures remain fail-fast; no app dependencies or signing behavior changed. Bash syntax check passed locally. Opened draft PR [#17](https://github.com/mindoblivion/USA-Commander/pull/17); keep it unmerged until a full clean CI run passes.


### Additional main-branch CI evidence — December 18, 2026 (continued)

- **Bloomline main** commit `33b017b3f1972489c65d0638b07854d79ba977da`: Android CI run 49697491728 passed. Unit tests, release lint, debug APK, release AAB, package/target metadata, privacy-policy availability, offline manifest, zip alignment, 16 KB compatibility and ephemeral CI-only signing verification all passed. This validates the main commit, not the stacked open PR #1/#3 heads.
- **Sand & Steel main** commit `a528b005491b25fbbec3d11988e624afbd448be0`: environment gate run 50243452239 passed (typecheck, Biome, unit/surface, collision and combat harnesses, production build/startup assets). Android rehearsal run 50243452206 also passed: tests, typecheck, sync, disposable-key AAB/APK build, signatures and 16 KB compatibility. Production release job was skipped by design; this is not a production-signed Play artifact.
- **Eldmere 3D Android repository** main commit `0917e11e083d5b2940b7e7af08aa476fbef5260d`: CI run 50012054741 passed both smoke/performance and full build/test jobs. This is separate from the Eldmere 2D Base44 prototype, whose editor preview status remains in error.
- **ScrapRush main** latest push run 50011986510 also failed before any runner was assigned (`runner_id: 0`, no steps); this is runner availability, not a reported source build error.
- **USA Commander main** latest CI run 50285713392: all checks before Gradle packaging passed; Gradle dependency resolution was rate-limited by Maven Central HTTP 429. Retry-only PR #17 is open/draft.
- **Hero's Trials and Scrap Yard Simulator** had no workflow runs associated with their latest main commits at this check. Do not infer green CI from the Base44 app build or from older unrelated PR runs.


### Hero's Trials stacked recovery PR consolidation — December 18, 2026 (continued)

- Rebased the run-completion idempotency guard directly onto the current `recovery/base44-source-export` head, preserving the newer in-game progress/history failure warnings. The old PR #4 target was 65 commits behind and unmergeable; its replacement was consolidated rather than forcing a conflict-prone merge.
- Added a shared `completeLocalRun` production service and integration tests for death/victory rewards, selected pass-and-play player data, malformed metrics, duplicate callbacks, replay claims and missing player slots. Added safe quota handling so a failed write cannot overwrite the only valid recovery backup. Preserved the recovery branch's merge-aware quest-progress logic and exposed separate stats/history/profile persistence results to the existing warning UI.
- Fixed replay identity: each replay increments the GameCanvas key; local pass-and-play replay returns to player one and clears the prior session's transient results.
- Consolidated the audio settings and app lifecycle PRs: audio volumes are normalized/clamped; menu and gameplay audio stop on background; actively running gameplay pauses and resumes only after a valid foreground transition; deliberate pauses remain paused. Added focused Node tests for settings, audio lifecycle and gameplay lifecycle.
- Opened consolidated rebased PR [Hero's Trials #12](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/pull/12), 17 files changed, 1,085 additions / 168 deletions. GitHub now reports it mergeable. It remains draft because the exact recovery-source `npm test`, `npm run lint`, `npm run typecheck`, `npm run build`, and physical lifecycle/replay checks have not been run on this head. No CI quota was spent.
- Closed superseded PRs #4, #5, #6, #7, #8, #10 and #11 with explanatory links; their work is retained in #12. The separate Base44 Hero's Trials app was not overwritten: its source is a different Base44-managed version (cloud-backed persistence) and must not be replaced with the exported local-only recovery branch.


### USA Commander PR queue correction — December 18, 2026

- Rechecked `main` package.json and package-lock.json directly. The patched overrides were already present on main (`@grpc/grpc-js` 1.14.7, `tar` 8.1.9, Vite 6.4.6), and the lockfile already resolves those versions. PR #16 contained no substantive change (only the final newline), so it has been closed as a no-op. The zero-vulnerability npm audit result remains valid for the current dependency tree; do not describe PR #16 as delivering the security fix.
- USA Commander PR #17 is still the only outstanding USA Commander code change: a narrow Gradle retry for Maven Central HTTP 429. It remains draft until full Android CI passes.


### Bloomline audio lifecycle hardening — December 18, 2026 (continued)

- Reviewed the stacked Bloomline title/gameplay music and progress-hydration PRs. Added explicit SoundEngine shutdown on ViewModel destruction (backgrounds active voices and cancels pending SFX jobs) and require a complete static PCM write before starting an AudioTrack, avoiding truncated playback. Mirrored the same fix into PR #1's head and PR #3's stacked head; both remain mergeable.
- Bloomline main CI is green, but these PR heads have not run their own tests/CI. Keep #1 and #3 open in dependency order until the test suite and device lifecycle checks pass.

### Eldmere user-supplied visual references recheck — December 18, 2026

- Library search surfaced five related user-provided images: a pixel mage spell illustration, a strength/magic hero pair, a 25-skill emote grid, and two skillcape emote sheets. The transparent skillcape sheet was inspected and split locally into 25 candidate skill thumbnails for visual review; several first-frame crops are incomplete because weapon/effect layers are disconnected, so they are not yet safe to ship as finished icons.
- These reference images are separate from the missing 138-file optimized WebP item/creature/armor pack specified in `web/SPRITE_ASSET_IMPORT.md`. The archive itself still was not found. Do not substitute the reference sheets or partial crops for that pack, and do not mark PR #17's binary asset import complete.


### Hero's Trials consolidated PR #12 static integration review — December 18, 2026 (continued)

- Reviewed the consolidated production completion service, local profile persistence, save recovery and integration tests directly on the PR head. Confirmed `recordRunStats` and `persistLocalProfile` return write-success booleans, while run-history persistence is checked separately; the existing failure banners are therefore driven by real write outcomes.
- Caught and corrected an integration defect before merge: `Game.jsx` had duplicate `onPlayAgain` JSX props and lacked the import for `createRunCompletionGuard`. The duplicate prop was removed and the helper import added. The GameCanvas callback signature and run-summary callback were also checked against the parent replay reset.
- PR #12 remains mergeable but draft. Its exact source package still requires `npm test`, `npm run lint`, `npm run typecheck` and `npm run build` on a real repository checkout; no CI or browser/device pass is claimed.


### USA Commander CI retry fix merged — December 18, 2026 (continued)

- Verified the exact bounded Gradle retry script with `bash -n` (PASS). It retries only explicit Maven Central HTTP 429 / Too Many Requests failures, caps Gradle workers at 2, and fails immediately for all other errors.
- Marked USA Commander PR #17 ready and merged it as squash commit `5eaa6916f6aadc53f7aa82640834666f059a68d7`. This is a CI reliability fix only. No Android Gradle build or full CI pass is claimed; the next Actions run must verify the retry and complete the APK/AAB, signer, 16 KB and offline-manifest gates. No workflow was manually dispatched, preserving the exhausted monthly Actions allocation.


### Hero's Trials PR #12 final static cleanup — December 18, 2026 (continued)

- Added pass-and-play transition timer cleanup on unmount/replay, reset persistence warning banners on replay, and corrected `persistLocalProfile` so invalid input returns `false` rather than a truthy profile object. This keeps the shared persistence contract strictly boolean and avoids stale timers updating an exited game.
- Rechecked consolidated PR #12 after these commits: GitHub reports it mergeable. It remains draft pending the exact recovery-source Node test suite, ESLint, TypeScript check and production build. No CI run was triggered due Actions capacity.


### ScrapRush workshop milestone chain implementation — December 18, 2026 (continued)

- Implemented the previously assigned workshop progression feature in a separate branch and opened draft [PR #8](https://github.com/mindoblivion/ScrapRush/pull/8), linked to mission issue #7. Adds a fifth PROJECTS tab with four ordered, claimable milestones tied to already-saved run counters: lifetime Scrap, lifetime Bolts earned, best Storm duration and elite Brute kills. Rewards are 50/75/100/150 Bolts.
- Project claims are one-time, require the previous project to be claimed, and persist in the existing meta save block. Progress derives from existing counters, so no legacy save data or run action is discarded. UI displays locked/active/claim/complete state and progress.
- Extended the standalone Java MigrationHarness with tests for out-of-order claims, rewards, duplicate claims, full/meta-only serialization and GameState copy. Static diff review confirms the three-file patch is clean and GitHub reports PR #8 mergeable. The harness and Android build have not run on this head because Actions capacity is exhausted; PR #8 remains draft until those checks pass.


### USA Commander Operation Iron Covenant — implemented and Android CI verified — December 18, 2026

- Added a persistent three-mission linked operation on the active Base44/GitHub main source: First Strike Protocol -> Decapitate Enemy Radar -> Bunker Buster Priority. Operation claims are sanitized and persisted in local saves and Firestore campaign snapshots; radar intel unlocks a $50,000 support bonus for mission 2, bunker support unlocks a $75,000 final-mission bonus, and each stage produces a saved after-action debrief. Commander Briefing now shows the three-stage tracker and an accessible debrief modal.
- Verification in the active Base44 source sandbox: 36 tests passed, TypeScript lint passed, production build passed; Base44 checkpoint `6b2524cd70cf21e59e074ca9` saved. The Base44-linked source already committed the nine-file change directly to GitHub main (`9e9d3ce56f0bb00503e7c30e8cb7a75a5e39e483`), so the duplicate PR #18 was closed and mission issue #15 completed.
- The new USA Commander main push workflow run **50293731008 completed successfully**: type-check, all Node tests, web build, Android offline bundle sync, Firebase-absence check, Android unit tests, release lint, debug APK, release APK, release AAB, ephemeral CI signer verification, 16 KB compatibility and offline manifest all passed. This is a CI-only disposable-key rehearsal, not a production-signed Play artifact. Physical-device acceptance and Play Console release checks remain open.

### Bloomline biome mastery implementation — December 18, 2026

- Opened draft [Bloomline PR #5](https://github.com/mindoblivion/Bloomline/pull/5) for 27 long-term mastery goals across all nine biomes. Each biome has 5 level clears (25 Seeds), 3 perfect three-star clears (50 Seeds), and full biome restoration (100 Seeds + 1 Spirit Dew). Progress is derived from the existing saved level-star map; claims use the existing persisted milestone ID set and the save sanitizer recognizes the new IDs. Valley Map displays the selected biome's mastery goals and claim controls; Valley Chronicles includes the full ledger.
- Added four unit tests for all biome goal sets, biome-scoped progress, full-restoration thresholds and save sanitization. GitHub reports PR #5 mergeable. Tests/Android CI and device UI validation have not run on this head because Actions capacity is constrained; keep draft until verified. This PR touches GameViewModel and will need a clean integration pass with the stacked audio/lifecycle PRs #1/#3.


### Sand & Steel Rival Schools rematch circuit — merged and verified — December 18, 2026

- Merged [PR #621](https://github.com/mindoblivion/Sand-and-Steel/pull/621) and closed mission issue #620. The first rival-school victory still unlocks Chapter 2; afterward, three escalating opponents (Veteran, Doctore, Primus) form a sequential rematch circuit. Wins advance, losses/withdrawals remain retryable, invalid/out-of-order results are rejected, and stage/attempts/wins/losses/completion persist in the profile story record. The tournament card offers the next opponent and escalating purse; post-fight narration records rematch outcomes.
- All PR checks passed: main quality/typecheck and combat harness, environment gate, Android rehearsal AAB/APK with disposable CI-only signing, 16 KB compatibility, and profiler package build. Production release job remained skipped by design. This is not a production-signed Play artifact.

### Scrap Yard Simulator deterministic shift economy and Play privacy disclosure — in validation — December 18, 2026

- Draft [PR #120](https://github.com/mindoblivion/ScrapYard-Simulator/pull/120) adds seeded contract generation with stable day/grade IDs, deterministic broker refresh salt, deterministic market forecast/drift from per-shift seeds, and regression tests for repeatable contracts and market snapshots. Existing daily jobs and the visible Objectives/Career UI already provide repeatable jobs and shift objective visibility; this change closes the remaining unseeded economy generation path.
- Added `.github/workflows/web-ci.yml` to run Vitest, TypeScript/Vite production build and Android WebView asset packaging for relevant changes. The first CI pass found an existing privacy-policy wording check that required the Android backup disclosure to be contiguous. Updated local English/Spanish policies in the PR and also updated the live GitHub Pages source repository `mindoblivion/scrapyard-privacy` (both language pages, date Dec 18) to use the exact backup/device-transfer wording. Public page deployment could not be independently confirmed by the web preview, so treat the source update as complete but the live deploy check as pending.
- The initial web test run exposed a balance assertion (7/10 simulated shifts reached three stars vs the existing maximum 5). Market forecast generation was revised to use a seeded local PRNG with a seed supplied at snapshot creation (the saved forecast remains stable across reloads), while contracts remain fully reproducible from day/reputation/refresh salt. A fresh CI run is pending; do not merge until both web and existing Play-policy workflows pass.

### Hero's Trials recovery-source CI coverage — December 18, 2026

- Merged workflow-only PR #13 into `recovery/base44-source-export`, adding that branch to the recovery validation workflow's PR filter and adding `npm run typecheck`. This fixes the previous condition where recovery PRs targeting that base branch received no CI at all. PR #12 has received an additional audio lifecycle repeat-cycle regression test, but no workflow run was visible at the time of this update; keep its stacked application changes unmerged until a clean run appears and passes.

### Bloomline and ScrapRush feature work — December 18, 2026

- Bloomline draft [PR #5](https://github.com/mindoblivion/Bloomline/pull/5) adds 27 biome mastery goals across nine biomes, with persistent Seed rewards and Spirit Dew for full restoration; tests cover progression and save sanitization. Its Actions failure had no job steps/logs (runner not assigned), so no source failure is established. Keep draft pending executable validation and integration with PRs #1/#3.
- ScrapRush draft [PR #8](https://github.com/mindoblivion/ScrapRush/pull/8) adds a four-step claimable Workshop Projects chain, with progress derived from existing lifetime counters and claims persisted in meta saves. Its Actions job also failed before any runner/steps/logs were created. Keep draft until MigrationHarness and Android CI execute.


### Tooling and live CI refresh — December 19, 2026

- **Shared development toolkit:** `mindoblivion/game-dev-toolkit` now contains the tool registry, shared quality baseline, per-game profiles, audit workflow, installation guide, and a developer-workspace bootstrap script. Project-specific `AGENTS.md` guidance has been merged into all eight game repositories. These were documentation-only changes; no game runtime dependencies were added.
- **Eldmere:** PR [#19](https://github.com/mindoblivion/eldmere-rpg/pull/19) merged after its CI run [50455494094](https://github.com/mindoblivion/eldmere-rpg/actions/runs/50455494094) passed. It adds the landscape HUD geometry helpers and a layout regression suite for the 16:9 / 20:9 mobile matrix. PR [#17](https://github.com/mindoblivion/eldmere-rpg/pull/17) remains draft/blocked until the original user-created 138-WebP archive is imported and its asset existence test reports PASS rather than SKIP.
- **Scrap Yard Simulator:** latest main Android release build [50461623723](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/50461623723) and CI [50461623642](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/50461623642) succeeded. PR #120's additional web/Android asset workflow passed [50296822315](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/50296822315), but its main CI [50296822245](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/50296822245) failed; do not merge until the failing check is understood.
- **ScrapRush:** PRs #5, #6 and #8 remain unmerged. PR #8's Android workflow failed [50292622094](https://github.com/mindoblivion/ScrapRush/actions/runs/50292622094), and recent main run [50397011480](https://github.com/mindoblivion/ScrapRush/actions/runs/50397011480) failed. Previous evidence records zero-step runner-start failures and unavailable logs; source failure is not established.
- **Bloomline:** PRs #1, #3 and #5 remain unmerged/stacked. PR #5 CI [50294664583](https://github.com/mindoblivion/Bloomline/actions/runs/50294664583) failed. Prior evidence records zero-step runner failures and unavailable logs; preserve the main branch baseline and do not infer a source defect from the job result alone.
- **Hero's Trials:** recovery PR #1 and follow-on PR #12 remain unmerged. PR #12's recovered-source run [50297297128](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/50297297128) failed, but its job logs were unavailable through the current connector. Main still does not contain the complete playable Android source.
- **USA Commander:** latest main CI after toolkit integration was still in progress at observation time; prior main CI [50383433329](https://github.com/mindoblivion/USA-Commander/actions/runs/50383433329) passed.
- **Sand & Steel:** latest main quality/environment checks after toolkit integration were still in progress at observation time; prior main quality and environment checks passed on Dec 18.
- **Frequency Z3R0:** no Actions runs surfaced in the current query. Treat CI as unverified, not green.
- **Tool installation limitation:** the bootstrap script is prepared in the shared toolkit, but it has not been executed because the connected GitHub integration does not expose the user's local coding-agent workstation. No CI reruns were triggered during this refresh to conserve limited Actions capacity.


### Android CI dependency-throttling diagnosis — December 19, 2026

Scrap Yard Simulator PR #120's failing CI was inspected at the job-log level: the web job passed, while Android unit-test dependency resolution repeatedly received HTTP 429 from Maven Central for Robolectric's `nativeruntime-dist-compat:1.0.20`. The existing retry script exhausted three attempts; no Kotlin compilation/test assertion failure was reported. PR [#131](https://github.com/mindoblivion/ScrapYard-Simulator/pull/131) now adds the official Gradle setup/cache action to the Android CI job. Its workflow run [50479621041](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/50479621041) was queued at the time of this update. Keep PR #120 unmerged until its source changes pass the full required checks; do not merge #131 until its own checks pass.


### Confirmed merges — December 19, 2026

- **Eldmere:** PR #19 (landscape HUD matrix and layout regression coverage) merged. Post-merge main CI [50479549363](https://github.com/mindoblivion/eldmere-rpg/actions/runs/50479549363) passed. PR #17 remains blocked on the missing original sprite archive.
- **Scrap Yard Simulator:** PR #131 (Gradle dependency caching) merged after web and Android compile/JVM test jobs passed in [50479621041](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/50479621041). The diagnosed Maven Central 429 issue now has a cache-backed mitigation. The post-merge main CI [50479783000](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/50479783000) was queued at observation time.
- **Frequency Z3R0:** PR #3 merged. Quality workflow now runs on relevant pushes and pull requests and executes both music and persistence smoke tests, lint, production build and npm audit. PR validation [50479691446](https://github.com/mindoblivion/Frequency-Z3R0/actions/runs/50479691446) passed. Post-merge main run [50479787269](https://github.com/mindoblivion/Frequency-Z3R0/actions/runs/50479787269) was queued at observation time. The existing TypeScript typecheck backlog is still open and Android packaging is not implemented.
- **Sand & Steel:** toolkit integration main quality/environment run [50479234159](https://github.com/mindoblivion/Sand-and-Steel/actions/runs/50479234159) passed.
- **USA Commander:** toolkit integration main CI [50479256821](https://github.com/mindoblivion/USA-Commander/actions/runs/50479256821) passed.

These are engineering/CI improvements only. They do not satisfy physical-device acceptance, production signing, store listing, privacy/data-safety declarations or other Play Console gates.


## Follow-up evidence refresh — December 19, 2026

The latest Scrap Yard Simulator CI run [50479621041](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/50479621041) completed successfully after PR #131 added Gradle dependency caching. Both Android steps passed (Kotlin compilation and JVM unit tests), and both web steps passed (tests and production build); the listing and privacy-policy checks also passed. This resolves the previously observed Maven Central HTTP 429 issue for this run. It does not satisfy physical-device acceptance or Play Console verification.

PR [#120](https://github.com/mindoblivion/ScrapYard-Simulator/pull/120), which adds deterministic shift contracts and market rewards, remains open and is not currently mergeable in GitHub metadata. Its successful workflow run is useful evidence, but it is not permission to merge while the PR is marked non-mergeable. Review branch conflicts and dependency relationship before changing its state.

The current portfolio sweep also confirms the following are still separate release blockers: Eldmere PR #17 needs the original 138-WebP creator archive imported and its asset-file check passing; ScrapRush PRs #5/#6/#8 need a reliable green Android build; Hero Trials PR #12 needs its recovered-source CI failure diagnosed; Bloomline PRs #1/#3/#5 need a reliable green Android CI run and stacked-branch reconciliation. Failed-job logs for the latest ScrapRush, Hero Trials and Bloomline runs were unavailable through the connected GitHub API (404 BlobNotFound); no source-level root cause is asserted.

No Actions reruns, physical-device tests, production signing, or Play Console actions were performed during this refresh.


## Portfolio continuation milestone — December 19, 2026

**Eldmere archive workaround implemented on feature branch:** the missing 138-WebP archive is no longer a hard runtime dependency. PR #17's feature branch now contains procedural React/SVG fallback art for item icons, creature portraits and armor previews. The original user-created WebP pack is documented as an optional future visual upgrade. This removes the need to locate an unknown archive just to render the UI.

**Integration status remains open:** Eldmere PR #17 is still draft and non-mergeable. Its branch has diverged from main (83 commits ahead / 36 behind at the latest comparison), so conflict reconciliation and a fresh green validation are required before merge. The new fallback has not yet been verified by a post-change CI run; no Actions rerun was triggered due capacity constraints. Physical-device landscape/touch checks and production signing remain separate gates.

Other portfolio blockers are unchanged from the December 19 evidence refresh above: ScrapRush, Hero Trials and Bloomline still need reliable CI diagnostics; Frequency Z3R0 still needs its typecheck backlog and Android packaging addressed. The next implementation milestone should be a conflict-clean Eldmere integration, followed by the first unresolved Android CI source diagnosis, rather than another broad cosmetic pass.


## Portfolio continuation update — December 19, 2026 (06:15 UTC)

- **Eldmere:** PR #17 now includes a per-instance SVG gradient fix (commit `e41940a89822ea1bcbc85ca87c61ec8bc3574e8b`), preventing duplicate SVG gradient IDs when many procedural sprites render together. This remains feature-branch-only, with no post-change CI run. PR #17 is still non-mergeable and diverged from main.
- **ScrapRush:** PR #5 and #6 are mergeable by GitHub metadata but their observed Android runs [49745132100](https://github.com/mindoblivion/ScrapRush/actions/runs/49745132100) and [50012883286](https://github.com/mindoblivion/ScrapRush/actions/runs/50012883286) failed; their logs are unavailable (404 BlobNotFound). PR #8 remains draft/non-mergeable and its Java migration harness has not been run. Do not merge based on source review alone.
- **Hero Trials:** PR #12 remains unmerged. Its recovered-source workflow [50297297128](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/50297297128) failed and logs are unavailable. No source root cause is established.
- **Bloomline:** PRs #1, #3 and #5 remain open. Their observed Android CI runs [50290749835](https://github.com/mindoblivion/Bloomline/actions/runs/50290749835), [50290766312](https://github.com/mindoblivion/Bloomline/actions/runs/50290766312) and [50294664583](https://github.com/mindoblivion/Bloomline/actions/runs/50294664583) failed; logs are unavailable. Keep the stack unmerged pending reliable validation.
- **Scrap Yard Simulator PR #120:** latest commit's web-and-Android asset CI [50296822315](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/50296822315) passed, but the broader CI [50296822245](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/50296822245) failed in Android JVM unit tests after Kotlin compilation passed. Web tests/build and listing/privacy checks passed. PR #120 remains draft and non-mergeable; diagnose Android test failure before merge.

No Actions runs were started during this update. Treat CI failures with unavailable logs as unresolved evidence, not proof of a source defect. Physical-device and Play Console tasks remain separate from repository/CI completion.


Eldmere procedural sprite regression coverage was extended on PR #17's feature branch (commit `a70f214f25de63a4ea84135eec02c7ecabfbd3f7`): the sprite-assets test now server-renders item, creature and armor fallbacks together and asserts all SVG gradient IDs are unique. The test is wired to the existing `npm run test:sprite-assets` script, but has not been executed in CI or locally. Main does not currently contain the `ItemSprite`/`CreatureSprite` components, so a direct fast-forward/one-file port is not possible; integration requires reconciling the feature branch's broader 83-ahead/36-behind history, not merely cherry-picking the sprite component.
## Portfolio continuation — deterministic market progression correction (2026-12-19)

PR #120 received an additional source-level correction. Market forecast helpers were seeded in the feature branch, but production call sites still relied on their random default. All store and save-migration call sites now pass the relevant day number; applying forecast drift uses the next day number. The helper defaults are now deterministic (seed 0), and a regression test covers repeated calls with identical inputs. Commits: `5e41b42`, `f5382c1`, `24a5d06`, `c6c1fee`.

This is a source-level correction only. The broader CI run still has a failed Android JVM unit-test job with unavailable logs; the PR is not release-cleared. No Actions rerun was started.

### ScrapRush workshop follow-up — 2026-12-19

PR #8's workshop project claim now increments `lifetimeBoltsEarned` as well as the wallet, consistent with the existing codex payout path. The regression harness now checks that reward accounting and Bolt Press progress include those rewards. Commits: `7d2dc1f`, `6b8ae51`. PR #8 remains draft and non-mergeable; the standalone migration harness and Android build are not yet validated. PR #5 and #6 remain unmerged pending validation.

### Bloomline art-provenance cleanup — 2026-12-19

- Removed every unverified raster image from the current Android source tree: the eight biome banners, valley hero, two texture tiles, launcher foreground bitmap, and all density-specific launcher PNGs. The current tree contains no JPG/PNG assets under `app/src/main/res`.
- Preserved biome panoramas in the repository-owned `BiomeArtCanvas.kt` procedural Compose renderer. Replaced slate/wood raster texture loading with deterministic in-memory bitmap patterns generated by `MaterialSurfaces.kt`; gameplay sluice and surface cards now use these generated tiles. Replaced the launcher bitmap with original vector XML and added API 24+ vector mipmap fallbacks.
- Updated `LICENSES.md` to record the current shipped art as repository-owned procedural/vector work. This clears the known image-provenance blocker for the current source tree; it does not certify the removed images or any future third-party art.
- Android CI run [50481250895](https://github.com/mindoblivion/Bloomline/actions/runs/50481250895) failed on the first push snapshot. GitHub exposed no job steps and the log download returns BlobNotFound, so the failure's cause is unknown; do not attribute it to these changes or claim validation. Later source commits were made after that run and have no recorded green run yet.

### Eldmere branch reconciliation — 2026-12-19

- Closed stale, diverged PR #17 after porting its relevant work to **draft PR #21**, branch `feature/eldmere-assets-mainline`. PR #21 is based on current main and compares as **15 commits ahead / 0 behind**; the old 83-ahead/36-behind history is no longer in the release path.
- PR #21 carries procedural SVG fallbacks, item/creature/armor integrations, the mobile-landscape HUD treatment, and the sprite regression suite. Its current head is `42c1ba9807732080915b74028489f57d6fb4da02`.
- PR #21 remains draft and unvalidated. No green CI, phone landscape acceptance, or production-signed AAB is claimed. Issue #18 remains open because the original creator-made WebP pack has not been imported and physical device checks are outstanding.

### CI refresh — 2026-12-19, 11:30 UTC

- **Bloomline:** Android CI runs [50481250895](https://github.com/mindoblivion/Bloomline/actions/runs/50481250895) and [50481298317](https://github.com/mindoblivion/Bloomline/actions/runs/50481298317) both report failure, but GitHub exposes no job steps (`steps: null`) and both log downloads return BlobNotFound. The failure reason is unknown; do not attribute it to the source changes. The second run includes the latest procedural-texture/launcher changes, but no green validation is recorded.
- **Eldmere PR #21:** the clean-mainline PR's CI run [50481605590](https://github.com/mindoblivion/eldmere-rpg/actions/runs/50481605590) was still in progress at this check. PR #21 is 15 commits ahead / 0 behind current main and remains draft. Await its final CI result before changing status.

### Eldmere PR #21 first CI findings — 2026-12-19

The first clean-branch run [50481605590](https://github.com/mindoblivion/eldmere-rpg/actions/runs/50481605590) built the web app successfully but failed two tests:
- `test:sprite-assets` bundled `react-dom/server` into ESM and hit esbuild's unsupported dynamic require of Node's `stream`. Fixed the script to use `--packages=external` on PR #21 head `b1c850b`.
- The HUD smoke matrix found a 26px target/toast overlap at 740×360. Added a 700–799px shallow-landscape target lane (220px card shifted 20px left) on PR #21 head `d2b89da`.

Both are targeted corrections from actual CI evidence. A new green CI run has not yet been observed; PR #21 remains draft. The previous 560×360, 640×360, 699×420, 800×360, 860×400, 900×405 and 360×640 smoke checks passed in that run.

### Scrap Yard Simulator Dependabot sweep — 2026-12-19

Eight new dependency PRs (#121–#128) were found. All eight are **1 commit ahead / 18 commits behind main**, so none is currently mergeable without rebasing.
- **Green CI:** #122 (framer-motion 15.0.3), #124 (TypeScript 7.0.2), #127 (Kotlin Compose plugin 2.5.0), #128 (Gradle wrapper 9.9.4). Their CI evidence is from the old base and must be rerun after rebase before merge.
- **Failed CI:** #121 (Compose BOM 2026.12.00) fails Android AAR metadata because Compose 1.13.1 requires compileSdk 37.1 while this app compiles against 36.1. Do not merge without a deliberate compileSdk/toolchain compatibility change.
- **Failed CI:** #123 (@vitejs/plugin-react 6.3.1) and #125 (Vite 8.4.4) were raised separately and each fails `npm ci` due to the other's peer-version requirement. They need a coordinated Vite 8 + plugin-react 6 update, not individual merges.
- **Failed CI:** #126 (react-dom / @types/react-dom 19.3.0) conflicts with the current React 18 type packages. Do not merge this isolated bump; React and type versions must remain aligned.
No Dependabot rebases or extra Actions runs were requested in this pass because of the repository's limited Actions budget.

### Open work-package sweep — 2026-12-19

- **Eldmere #18:** draft PR #21 is the clean-mainline replacement for closed, diverged PR #17. Two CI issues have targeted fixes, but no green rerun or physical-phone acceptance is recorded; the original WebP archive remains unavailable.
- **Sand & Steel #329/#575:** device acceptance, representative low-end performance metrics and policy/Play Console validation remain physical-device/owner gates.
- **Scrap Yard #119:** current mill contracts already surface in ObjectiveTracker and settle on sale; PR #120 hardens determinism. Full repeatable-contract acceptance and green Android JVM tests remain outstanding.
- **ScrapRush #7:** PR #8 implements the four-step persistent project chain and reward-driven Bolt progression; harness and Android validation remain outstanding.
- **Hero Trials #9:** PR #12 does not yet provide the requested durable staged transaction across stats, history and profile writes.
- **Bloomline #4:** unverified raster artwork is removed and procedural/vector replacements are in source; biome mastery remains unimplemented, and the latest Android CI runs failed without accessible steps/logs.
- **Frequency Z3R0 #1:** offline-ready vertical slice, focused typecheck, full gameplay regression and Android packaging remain open.

No current open PR is safe to merge. Dependency PRs #121–#128 are 18 commits behind main; only #122, #124, #127 and #128 passed CI on their stale bases. No signing keys or Play uploads were attempted.

### Hero Trials PR #12 transaction follow-up — 2026-12-19

- Implemented a durable run-completion ID in the save (bounded to the latest 100), plus a staged journal containing the absolute post-run save snapshot and stable run-history row. The save and profile now commit in one write; history is an idempotent upsert by completion ID. Startup and subsequent completions replay any pending journal. Explicit profile reset discards a staged transaction.
- Game session IDs are scoped by game instance and local pass-and-play player. Integration tests now cover an interrupted history write, primary-save failure/recovery, duplicate replay and distinct pass-and-play IDs.
- PR #12 head: `0b501bbc7f0ca96a17266f73d8c3cd74ef6888c2`; PR metadata says mergeable. Its latest workflow [50482178506](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor/actions/runs/50482178506) failed before GitHub exposed any job steps; log download returns BlobNotFound. The source changes are not validated yet. Do not merge until a full recovered-source test/lint/typecheck/build run succeeds.

## Portfolio recheck — 2026-12-20 (supersedes older status rows above)

This section records the latest repository state and overrides any earlier PR/CI status in the historical notes above.

| Repository | Latest verified progress | Remaining release gate |
|---|---|---|
| **Eldmere** | PR #21 merged to main as `b888aaff`. The clean-mainline port includes archive-independent procedural item/creature/armor art, Elder Scrolls-inspired mobile-landscape HUD styling, compact-landscape viewport smoke coverage, and the per-instance SVG gradient fix. CI run [50696954599](https://github.com/mindoblivion/eldmere-rpg/actions/runs/50696954599) passed build, full test suite, browser smoke and performance checks. | Physical Android landscape/touch/safe-area/performance acceptance; production-signed AAB and Play Console/pre-launch checks. |
| **Scrap Yard Simulator** | PR #120 is merged. PR #134 merged dependency majors with both [Web/Android asset CI](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/50681869643) and [CI](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/50681869480) green. PR #133 finalized Data Safety answers. No open PRs were returned in the current inventory. | Physical-device acceptance, final signed AAB/certificate verification, and Play Console closed-test/production gates. |
| **ScrapRush: Hoard Survival** | PR #8 closed as superseded by PR #11. PR #11 contains the resolved workshop chain and reward-accounting regression; PRs #5/#6 remain open. The recent Android build for #11 failed; job logs return BlobNotFound. | Diagnose CI failures and run the Java harness/Android build before merging; physical-device acceptance and Play submission remain. |
| **Hero Trials** | PR #1 remains the draft Base44 source-recovery branch; PR #12 targets that recovery branch, not main. Its latest recovered-source workflow failed and job logs are unavailable. Main still has no playable application source tree. | Complete source recovery into main, remove/replace Base44 runtime dependencies, establish a playable offline vertical slice, then validate packaging and release. |
| **Bloomline Alpha** | PR #5 adds 27 biome mastery goals with compact-screen collapse; PR #1 adds title/gameplay 16-bit music and lifecycle handling; PR #3 stacks save-hydration protection on #1. The recent Android CI runs for #1, #3 and #5 failed; job logs/steps are unavailable. | Diagnose Android CI before merging any of the three; physical-device layout/audio/save checks and production store assets/signing remain. |
| **Frequency Z3R0** | PR #8 removed the Base44 auth/cloud-save scaffold in favor of local-only saves; its quality gate [50685576138](https://github.com/mindoblivion/Frequency-Z3R0/actions/runs/50685576138) passed. | Focused typecheck and gameplay regression coverage, offline asset localization, and a reproducible Android/Capacitor wrapper remain. |
| **Sand & Steel** | PR #625 retired large root placement archives; [Environment gate](https://github.com/mindoblivion/Sand-and-Steel/actions/runs/50588285171) and [Main quality gate](https://github.com/mindoblivion/Sand-and-Steel/actions/runs/50588285164) passed. Walter's Dec 20 v1.0 scope is the Colosseum-only career slice. | Device acceptance, low-end performance metrics, production signing and Play policy/Console checks. |
| **War Commander** | Project rename PR #24 merged; [CI 50614424507](https://github.com/mindoblivion/War-Commander/actions/runs/50614424507) passed. Current docs retain the offline/no-ads/no-IAP declaration. | Real-device QA/screenshots, signing and Play Console closed testing. |

No unvalidated PR was merged in this pass. Eldmere #21 is the only newly merged gameplay/UI feature here, because its full CI run passed after the final source correction. Failed runs are not being rerun while Actions capacity is constrained; their missing logs are recorded as unknown causes, not diagnosed code failures.

### Sand & Steel scope-gate follow-up — 2026-12-20

The Colosseum-only v1.0 ruling is implemented through `src/utils/releaseScope.ts`: racing entry and purchases are blocked while owned racing records/previews remain preserved. The pre-race panel shows a disabled “Racing deferred” action. Legacy source-string tests were updated and `releaseScope.test.ts` now checks the visible/functional gate. Commits: `c34081f`, `4779bc2`, `0d62ad4`, `ab8a570`. The previous PR #625 Main quality and Environment gates passed before these latest source/test commits; no CI result for this follow-up is recorded. Keep the new gate marked unvalidated until the suite runs.

### Post-merge mainline follow-ups — 2026-12-20

- **Eldmere:** main commit `de70f2d` adds a 44px More-actions control, explicit expanded/pressed accessibility states, and a Craft entry in the compact actions. PR #21's green CI predates this post-merge commit; run the existing checks when Actions capacity permits.
- **Frequency Z3R0:** main commit `d14c8c8` adds a PWA favicon and standalone landscape web manifest. This is web metadata only, not Android packaging.
- **Scrap Yard Simulator** and **ScrapRush:** latest main commits are store-copy/readme corrections only; no game source changes.
- **War Commander** and **Bloomline Alpha:** latest main commits are README/store/device documentation updates only.
- **Sand & Steel:** the Colosseum-only racing gate and its updated regression assertions are in main, but post-PR #625 validation is pending as noted above.

### Hero Trials live Base44 source access — 2026-12-20

The connected Base44 app list confirms the original app **“Hero's Trails (wip) (Copy)”** is still present (app ID `6a6e568f57eb4d23d5c00606`). However, Base44 reports the workspace is out of integration credits and has paused sandbox-bridge tools. I stopped without retrying. The GitHub recovery snapshot remains inspectable, but the live Base44 workspace cannot currently be rechecked or exported again. To resume live-source reconciliation, the owner must add Base44 integration credits or wait for renewal; no GitHub source was changed based on an assumption about the inaccessible app.

### Review-safety status — 2026-12-20

To prevent accidental merge of code with failed/unavailable validation, these open PRs were converted to draft and their bodies now state the evidence gap: ScrapRush #5/#6/#10, Hero Trials #12, and Bloomline Alpha #1/#3. ScrapRush #11 and Bloomline #5 were already draft. These are review-state changes only; no CI reruns were started. Reopen for review only after the corresponding tests/builds pass.

## Complete repository inventory — 2026-12-20

The linked GitHub account currently exposes 14 repositories under `mindoblivion`. The active game portfolio is eight Android game repositories plus one separate web product:

- **Android game portfolio:** Eldmere RPG, War Commander (formerly USA Commander), Sand & Steel, Scrap Yard Simulator, ScrapRush: Hoard Survival, Hero Trials, Bloomline Alpha, Frequency Z3R0.
- **Separate web product:** **Duelz** — a play-money simulated-casino / sportsbook application. It has no Android wrapper, package ID or CI workflow and is not included in the current Play upload queue. A dedicated [Duelz release-readiness audit](https://github.com/mindoblivion/Duelz/blob/main/RELEASE-READINESS.md) records its single-instance server constraint, web deployment gates and Play-policy-sensitive disposition. Keep its currency strictly non-purchasable/non-redeemable and do not assume Android eligibility without a separate policy review.
- **Supporting repositories, not standalone games:** `Glb-files-for-military-vehicles` (3D asset library), `scrapyard-privacy` and `game-privacy` (privacy-policy sources), `game-dev-toolkit` (shared development/audit tooling).
- **Archived placeholder:** `123` (archived README-only AI Studio stub; not a game release target).

Duelz's play-money-only claim and current lack of real-money deposits/cashout are recorded in its README and release audit. Google Play's current [Real-Money Gambling, Games, and Contests policy](https://support.google.com/googleplay/android-developer/answer/9877032) distinguishes licensed real-money gambling from other content; the product still needs accurate simulated-gambling content rating and a separate submission review if Android distribution is ever considered.

**Repository-location exception:** the separate **Scrapyard Singularity** project referenced in prior planning is not present as a standalone repository in the 14-repository inventory visible to this GitHub connection. No code was guessed or changed for it. Its repository may be under another owner/account or still need to be created/imported; it remains outside the verified board until its source location is available.

ScrapRush clarification: PR #10 (four original Blender wave-3 props) is also open as draft after its Android build failed without accessible job logs; it is not merged. PR #11 remains the resolved workshop-chain path, and #5/#6 are draft until validation.

## 2026-12-21 — deterministic economy fix merged and main CI green

PR #120 merged to main as `584ca3ec7ce53f98cab07ede2b44dea41cb58317`. The seeded market forecast and mill-contract generation changes now land on main, including the production day-seed call-site correction and deterministic helper defaults.

Main CI run `50682967449` on `4e903e88d328da5b19f501116fe8764b2eca8a81` passed both jobs: Android Kotlin compilation, Android JVM unit tests, web Vitest, production Vite build, dependency audit, Play listing check and privacy-policy check. This is CI evidence, not physical-device acceptance or Play Console approval. Earlier failure logs for the previous main build were not retained; this later full green main run supersedes that failure for the current commit.
