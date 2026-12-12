# Master Game Release Board

**Maintainer:** mindoblivion  
**Last reviewed:** December 12, 2026  
**Purpose:** Single source of truth for engineering readiness, physical-device acceptance, and Google Play Console readiness across the active Android game repositories.

## How to read this board

- **Engineering / CI** means source code, automated tests, Android packaging, release workflow, and repository documentation.
- **Physical device** means a real install on representative Android hardware, including lifecycle, performance, touch, save, and visual checks. CI does not satisfy this gate.
- **Play Console** means declarations, store listing/assets, products, test tracks, account eligibility, and production access. Repository files do not prove that Console tasks are complete.
- A project is **upload-ready** only when all three tracks are green and the production AAB is signed with the correct upload key.
- Status is evidence-based. Unknown means not verified, not assumed complete.

## Priority order

| Priority | Game / repository | Current state | Engineering / CI | Physical device | Play Console |
|---:|---|---|---|---|---|
| 1 | [Scrap Yard Simulator](https://github.com/mindoblivion/ScrapYard-Simulator) | Closest to submission | 🟢 Main CI passed; PR #64 merged | 🟠 Not yet signed off | 🟠 Product, billing tests, listing/track and account gates remain |
| 2 | [ScrapRush](https://github.com/mindoblivion/ScrapRush) | Release candidate v1.3.6 / vc23 | 🟢 Four harnesses, Android build and rehearsal AAB/16 KB gates passed | 🟠 Acceptance checklist not completed | 🟠 Production-key AAB, feature graphic export, screenshots and Console gates remain |
| 3 | [USA Commander](https://github.com/mindoblivion/USA-Commander) | Implemented game; release prep | 🟠 Native Gradle release gates added; run 48988597130 pending | 🟠 Not yet signed off | 🟠 Production signing, store assets/listing and Console setup remain |
| 4 | [Eldmere RPG](https://github.com/mindoblivion/eldmere-rpg) | Implemented RPG; test debt | 🟠 CI green, but extra/unwired tests and combat test gaps need reconciliation | 🟠 Not yet signed off | 🟠 Production signing, assets/listing and Console setup remain |
| 5 | [Sand & Steel](https://github.com/mindoblivion/Sand-and-Steel) | Playable Colosseum vertical slice | 🟢 Main environment gate passed; Android/device acceptance still open | 🟠 Incomplete device acceptance | 🟠 Signed AAB, listing, assets and Console setup remain |
| 6 | [Bloomline](https://github.com/mindoblivion/Bloomline) | Native Android game; release automation gap | 🔴 No GitHub Actions workflow found; add CI and validate game loop | 🟠 Not yet signed off | 🟠 Signing, store assets, privacy/licensing and Console setup remain |
| 7 | [Hero's Trials: Horde Survivor](https://github.com/mindoblivion/Hero-Trials-Horde-Survivor) | Placeholder repository | 🔴 No game implementation or Android build found | ⚪ Not applicable until a playable build exists | ⚪ Not applicable until a release candidate exists |

## Active work queue

### Priority 1 — Scrap Yard Simulator

**Repository:** `mindoblivion/ScrapYard-Simulator`  
**Current main:** `02a4e013` — PR #64 merged  
**Latest verified CI:** [run 48987172138](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/48987172138)

Engineering:
- [x] PR #64 deduplicating machine/vehicle components merged.
- [x] Android Kotlin compilation and JVM unit tests passed.
- [x] Web listing/artifact validator passed.
- [x] npm dependency installation and security-advisory gate passed.
- [x] Vitest suite passed.
- [x] TypeScript/Vite production build passed.
- [ ] Reconcile release docs with current version/build and verify no stale instructions.
- [ ] Build and verify a production-key AAB through the release workflow.

Physical-device — owner acceptance:
- [ ] Install release-signed build on a recent Android phone.
- [ ] Test first shift, all core jobs/machines, forklift, vehicle dismantling/crushing, foundry and progression.
- [ ] Test autosave, two-copy recovery, force-stop/relaunch and Android backup behavior.
- [ ] Test Yard Owner Pass purchase, pending payment, restore and refund.
- [ ] Test low-end device at Low graphics/30 FPS and recent device.
- [ ] Review Play pre-launch report after first track upload.

Play Console — owner/console:
- [ ] Confirm upload key custody and configure all three GitHub Actions secrets.
- [ ] Create app/listing and complete declarations from `play/`.
- [ ] Create/activate `yard_owner_pass` at USD 4.99; add license testers.
- [ ] Upload production-key AAB to internal/closed testing.
- [ ] Complete applicable closed-test requirement (12 opted-in testers for 14 continuous days if account eligibility requires it).
- [ ] Request production access and stage rollout.

### Priority 2 — ScrapRush

**Repository:** `mindoblivion/ScrapRush`  
**Current main:** `a715441e` — v1.3.6 / versionCode 23  
**Latest verified CI:** [run 48988099699](https://github.com/mindoblivion/ScrapRush/actions/runs/48988099699)

Engineering:
- [x] Save migration, localization/accessibility, save/performance and mobile-layout harnesses passed.
- [x] Debug APK and minified release rehearsal APK/AAB built.
- [x] Rehearsal signing and 16 KB native alignment passed.
- [x] Production-key workflow added with signer-fingerprint gate.
- [ ] Export Canva feature graphic as 1024×500 PNG and commit to `store-assets/feature-graphic-1024x500.png`.
- [ ] Configure production signing secrets only after verifying the original upload key/listing relationship.
- [ ] Build and verify the real production-key AAB.

Physical-device:
- [ ] Complete `play-readiness/DEVICE-ACCEPTANCE.md` on a physical phone.
- [ ] Capture eight genuine gameplay screenshots from v1.3.6.
- [ ] Verify touch, lifecycle, save recovery, privacy browser handoff, heat and frame pacing.

Play Console:
- [ ] Finish listing, declarations and artwork upload.
- [ ] Upload signed AAB to the applicable test track.
- [ ] Complete closed test / production access requirement if applicable.

### Priority 3 — USA Commander

- [x] Re-audit current CI, package ID, manifest permissions, release workflow and store package.
- [x] Add native CI: Capacitor sync, Android unit tests, release lint, debug APK and release AAB build, plus Firebase-offline asset assertion.
- [x] Diagnose first native CI failure: Capacitor 8.6 compiles with Java 21; JDK 17 produced `invalid source release: 21`.
- [x] Correct CI toolchain to JDK 21.
- [ ] Confirm corrected native CI run 48988976184 passes; fix any further failures.
- [ ] Build production-key AAB and verify signer.
- [ ] Complete device acceptance: mission flow, controls, vehicle damage/repair, saves, performance and lifecycle.
- [ ] Complete listing, declarations, assets, testing and rollout.

### Priority 4 — Eldmere RPG

- [ ] Reconcile test files against actual CI discovery; wire valid suites into CI.
- [ ] Repair missing test imports and combat assertions; do not hide failing tests by excluding them.
- [ ] Re-run full web/native CI and Android bundle.
- [ ] Complete device acceptance: exploration, combat, quests, equipment, progression, saves and recovery.
- [ ] Resolve store-art/feature-graphic discrepancies; produce production-key AAB and complete Console tasks.

### Priority 5 — Sand & Steel

- [ ] Confirm current main branch is the sole release source and compare stale branches before merging anything.
- [ ] Keep release scope to the playable Colosseum vertical slice; do not make unbuilt roadmap features release blockers.
- [ ] Complete Android rehearsal and physical-device acceptance on the target phone.
- [ ] Fix any controls, safe-area, lifecycle, save or performance defects.
- [ ] Produce production-key AAB and complete store listing/declarations/assets/testing.

### Priority 6 — Bloomline

- [ ] Add GitHub Actions CI for Gradle/Android compilation, unit tests, lint and bundle rehearsal.
- [ ] Validate campaign level solvability and generated-level rules.
- [ ] Validate gameplay loop, progression, saves, restore and accessibility.
- [ ] Confirm whether Gemini/AI capability ships; if it does, move secrets off-device and audit network/data disclosures.
- [ ] Verify package ID, signing config, assets, privacy policy, licenses and Play Console declarations.
- [ ] Complete physical-device acceptance and production-key AAB.

### Priority 7 — Hero's Trials: Horde Survivor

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

## Work log

| Date | Repository | Change / evidence | Result |
|---|---|---|---|
| 2026-12-12 | Scrap Yard Simulator | Main CI run 48987172138; PR #64 merged | Android + web checks passed |
| 2026-12-12 | ScrapRush | Main release rehearsal run 48988099699 | All release harnesses/build/signature/alignment checks passed; rehearsal key only |
| 2026-12-12 | USA Commander | Commit 904049b7 adds native Gradle CI; first run exposed JDK 17 vs Capacitor 8 Java 21 requirement. Commit 00232df6 switches CI to JDK 21. | First run failed for toolchain mismatch; corrected run 48988976184 queued |

Update this board whenever a task changes state. Keep human/device/Console work explicitly separate from code and CI work.
