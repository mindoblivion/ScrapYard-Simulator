# Scrap Yard Simulator — Closed-Test Readiness Board

**Owner:** Walter / mindoblivion  
**Priority:** P0 — sole active game-project priority  
**Audit date:** 2026-12-28  
**Repository:** https://github.com/mindoblivion/ScrapYard-Simulator  
**Default branch:** main  
**Package:** `com.mindoblivion.scrapyard`  
**Test target:** Google Play closed test, at least 12 opted-in testers for 14 continuous days  
**Launch rule:** Do not start the 14-day clock until Walter confirms the email prerequisites are complete and explicitly authorizes the Play Console action.

> Status vocabulary: **VERIFIED** = current evidence checked; **OPEN** = not yet verified or work remains; **IN PROGRESS** = actively being handled; **WALTER GATE** = requires Walter, physical device, signing custody, email, or Play Console. A file existing is not proof that the live Play Console value is correct.

## Historical audit snapshot (superseded; retained for audit trail)

- Repository metadata confirms the exact repo and default branch `main`; connected GitHub account has admin/push permissions.
- Recent commit search returned `0e355737afeca3b3177446b7b1086c465f923bd9` (Dec 27, 2026), message: “ScrapYard friction fixes: title, controls, guidance, pass button.” Treat this as the latest observed commit, not a guaranteed branch HEAD until the ref is independently re-pinned.
- Latest observed commit has no combined status contexts returned. This is **UNKNOWN / not CI-green**, not a pass or failure.
- Open issue: [#119 — make the yard feel alive between jobs](https://github.com/mindoblivion/ScrapYard-Simulator/issues/119).
- Open PRs observed: [#140 lucide-react major bump](https://github.com/mindoblivion/ScrapYard-Simulator/pull/140), [#139 web dependency group](https://github.com/mindoblivion/ScrapYard-Simulator/pull/139), [#138 core-ktx](https://github.com/mindoblivion/ScrapYard-Simulator/pull/138), [#137 fragment-ktx](https://github.com/mindoblivion/ScrapYard-Simulator/pull/137), [#136 actions/checkout](https://github.com/mindoblivion/ScrapYard-Simulator/pull/136). Each requires diff, base/head, compatibility and CI review before merge; no blanket dependency merges.
- Existing `play/RELEASE_CHECKLIST.md` and `play/DEVICE-ACCEPTANCE.md` are useful but contain historical evidence from Dec 17 and an older candidate (2.0 / 199). Re-pin and refresh before any release claim.
- README documents React 19 + TypeScript + Three.js / React Three Fiber + Vite, a Kotlin Android WebView shell, local IndexedDB/localStorage saves, offline gameplay, and Google Play Billing as the only network-dependent feature.
- Repository test commands documented: `cd web && npm ci && npx tsc -b && npx vitest run && npm run build`; Android workflow compiles Kotlin and runs JVM tests. Exact current test counts and fresh run outcomes remain to be captured.
- The last recorded release rehearsal used a disposable key and explicitly was **NOT FOR PLAY**. Production signing, physical-device acceptance, and Play Console state are not verified by that rehearsal.

## Current live checkpoint — December 28, 2026

**Documentation checkpoint base:** `eb691fd16878f2f99cad1a1ce14ce183ae1341d8` (main before this documentation-only update).  
**Validated current source + test SHA:** `f330aff3d1e9baf6315937ce1c7ee90e2b30046d` (includes the current-main contract recovery diagnostic test).  
**Production gameplay source SHA:** `913439d1012a78c326475abc4da389c095c3d5b3` (subsequent changes were test/documentation-only).

- **PR #142 MERGED:** reset the process-local Yard Hands conveyor and scale-runner accumulators when starting a fresh yard. The existing regression test had shown that old-yard fractional timer progress could trigger automation too early in the new yard.
- **PR #143 MERGED:** added a save/load regression test for Gate & Scale. Hot-load settlement, hauler-route settlement, scale-ticket audit markers and lifetime totals survive serialization; repeating those actions after restore cannot pay or charge cash again.
- **Main CI PASS:** [run 52326881696](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52326881696), SHA `f330aff3d1e9baf6315937ce1c7ee90e2b30046d`: 62 test files / 693 web tests, TypeScript build, production Vite build, zero npm vulnerabilities, Android Kotlin compilation and JVM tests.
- **Web + Android asset CI PASS:** [run 52326881913](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52326881913), same SHA.
- **Previous Android release rehearsal:** [run 52324705358](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52324705358), workflow run #216 / versionCode 316 / versionName 2.0. Debug build, throwaway-key release rehearsal, signature verification, R8 bridge/Billing preservation and 16 KB alignment passed. Artifacts are debug APK, rehearsal APK marked NOT FOR PLAY, and R8 mapping. Production upload-key secrets were absent; production signing and AAB upload were skipped.
- **Previous Android release rehearsal PASS:** [run 52325456628](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52325456628), workflow run #217 / versionCode 317 / versionName 2.0. Throwaway-key release rehearsal, signature verification, R8 bridge/Billing preservation, 16 KB alignment, debug APK and NOT-FOR-PLAY rehearsal APK artifacts all passed. Artifacts: `scrapyard-release-rehearsal-NOT-FOR-PLAY-317`, `scrapyard-debug-apk-317`, and `scrapyard-r8-mapping-317`. Production upload-key secrets were absent; production signing and AAB upload were skipped.
- **PR #141 CLOSED / superseded:** its old-base $80 cash delta (expected 592.5, received 672.5) did not reproduce in the current-main diagnostic merged as PR #146. The stale PR was closed unmerged; no production duplicate-payout defect was confirmed.
- **Dependency PRs #136–#140 remain under review:** their base snapshots are stale and their previous checks predate the Yard Hands timer fix. No blanket dependency merges; the broad Rapier/TypeScript/Vite group and lucide-react major remain deferred.
- **Physical-device acceptance remains OPEN:** Galaxy S24 and lower-end Android testing, lifecycle/save recovery, sustained-play performance, Billing purchase/pending/restore/refund, current screenshots and Play-delivered installation have not been verified in this checkpoint.
- **Walter gates remain:** production upload key and four GitHub secrets; inspect the actual highest version code and upload certificate in Play Console; finish owner email prerequisites; explicitly authorize any Play Console upload or closed-test publication. No Play Console action or 14-day tester clock has been started.

The source and automation checks are green on current source + test SHA `f330aff3d1e9baf6315937ce1c7ee90e2b30046d`. The post-merge Android release run #218 / versionCode 318 / versionName 2.0 also passed its throwaway-key rehearsal, signature, R8 bridge/Billing and 16 KB checks. Artifacts: `scrapyard-release-rehearsal-NOT-FOR-PLAY-318`, `scrapyard-debug-apk-318`, and `scrapyard-r8-mapping-318`. Production signing and AAB upload remain skipped because owner-controlled secrets are absent. This is not a claim that physical-device acceptance, production signing, Play Console review or closed testing is complete.

## P0 — Repository baseline and release control

- [ ] Re-pin `main` HEAD SHA immediately before every work slice; record date, SHA and dirty/clean state.
- [ ] Read current README, changelog, release checklist, device matrix, policy docs, asset ledger, workflow files and all relevant project notes.
- [ ] Inspect all open PR diffs, changed paths, base/head SHAs, mergeability, checks and dependency interactions. Do not merge majors merely because Dependabot opened them.
- [ ] Inspect issue #119 and decide whether it is launch-critical, a safe pre-test improvement, or post-test scope. Keep feature creep out of the test freeze.
- [ ] Establish a release branch/tag policy and a single candidate versionName/versionCode. No version-code collision with any version already uploaded to Play.
- [ ] Refresh `play/RELEASE_CHECKLIST.md`, `play/DEVICE-ACCEPTANCE.md`, and this board with evidence and timestamps after each verified slice.
- [ ] Record rollback anchor: previous accepted commit SHA, prior signed artifact identity, and exact revert/rebuild path.
- [ ] Confirm GitHub Actions billing/quota and runner availability. If CI is blocked, record **BILLING/INFRA BLOCKED**; never label checks passed.

## P0 — Build, source integrity and automated quality

- [ ] Clean-clone reproducibility: documented Node/npm/JDK/Android SDK versions; lockfile install succeeds without hidden local state.
- [x] TypeScript project build/typecheck passes with no ignored diagnostics (latest CI run 52162651139).
- [x] Full Vitest suite passes: 47 test files / 565 tests; no skipped tests reported; latest measured duration 5.16s. Historical baseline delta was not recorded.
- [x] Production Vite build passes; no build errors or unresolved imports reported in CI.
- [x] Android Kotlin compile and JVM/Robolectric test task pass. Exact Android test count was not extracted from the job log.
- [x] Android web-asset bundling and postbuild pass in the release rehearsal; bundled entrypoint/assets checks pass.
- [x] Release minification/R8 and mapping check pass on the disposable rehearsal; JS bridge, save/import methods and Play Billing classes are preserved.
- [x] AAB structure, disposable-key signature and 16 KB checks pass on the rehearsal. Production signing and the Play-delivered artifact remain Walter gates.
- [ ] Manifest merger report reviewed: only expected permissions/features; no accidental camera, location, microphone, contacts, broad storage or advertising identifiers.
- [x] npm audit reports 0 high / 0 critical on latest CI; dependency lockfile/license sweep refreshed.
- [ ] Reproducible build inputs and workflow action versions reviewed; least-privilege workflow permissions; no secrets echoed or uploaded.
- [x] CI green on current main source baseline SHA `a8d11f3b21843a0b3b753bfb314de1031c663cb3` (run 52162651139). This is not yet the final signed test candidate.

## P0 — Gameplay loop and simulation correctness

- [ ] First launch, worker/profile creation, tutorial, first delivery, inspection, negotiation, sorting, processing, weighing, sale and end-of-shift loop works without developer tools.
- [ ] Every job objective explains what to do, where to do it and how progress is counted; pass/skip/close buttons behave and recover cleanly.
- [ ] All machine interactions have correct prerequisites, input/output accounting, feedback, cycle completion, blocked-state recovery and safe reset.
- [ ] Delivery inspection and magnet testing distinguish materials/contamination accurately; negotiation never creates negative or impossible transactions.
- [ ] Scale estimate, market quote, actual payout, fees, bonuses and shift ledger reconcile exactly.
- [ ] Sorting bins accept only valid materials; purity/quality bonuses are awarded once and only under printed conditions.
- [ ] Wire stripper: cable input, blade gap/feed speed, jam/overload, copper and insulation outputs, wear and costs.
- [ ] Baler: accepted materials, load limits, door/guard interlocks, pressure/cycle, bale output, mass conservation and recovery.
- [ ] Dismantling bay: vehicle purchase, fluids, battery/catalytic converter/engine/wheel outputs, disposal costs and no duplicate extraction.
- [ ] Crusher/separation: shell intake, safety gates, crush cycle, material outputs, mass balance and inventory accounting.
- [ ] Foundry: allowed feedstock, temperature/flux/power costs, trip/cooldown, pour output, yield and ledger reconciliation.
- [ ] Forklift: steering, forward/reverse, mast, fork height/tilt, pickup/drop, load stability, collision, bounds and input cancellation.
- [ ] Conveyor, magnet crane, auto-sort and owner-pass machines respect unlocks, upgrade levels, capacity and exactly-once rewards.
- [ ] Daily jobs, contracts, achievements, market shifts, weather, loans, crew wages, upgrades, prestige/Legacy and offline earnings are deterministic where promised and cannot double-pay.
- [ ] No softlocks, inaccessible objectives, dead-end progression, impossible contract, NaN/Infinity or negative/unknown material states.
- [ ] Economy pacing is checked over seeded multi-shift simulations, including new-player, average and high-progression paths.
- [ ] Printed odds/chances, quality, prices, rewards, multipliers and difficulty effects match the implementation exactly.
- [ ] Issue #119 yard-life improvements are either completed and tested or explicitly deferred until after the test; do not let optional ambience delay a stable candidate.

## P0 — Save system, recovery and data integrity

- [ ] Save schema inventory documented; every new field optional/additive and sanitized with safe defaults.
- [ ] Oldest supported saves load; current saves load; malformed, truncated, oversized and unknown-version saves fail safely.
- [ ] Migration is idempotent: repeat load/save/reload does not drift values or duplicate rewards.
- [ ] IndexedDB primary path and localStorage fallback both tested, including blocked storage, quota exhaustion and transaction abort.
- [ ] Rotating save copies survive interrupted writes; never destroy the only valid save during recovery.
- [ ] Autosave triggers after purchases, sales, job settlement, machine state changes and progression milestones.
- [ ] Background, process death, force-stop, OS reclaim and normal relaunch restore a coherent yard without duplicate settlement.
- [ ] Import/export validates schema, file size, UTF-8, numbers, nested objects and compatibility before replacing a slot.
- [ ] Corruption tests use disposable profiles only; primary player saves are never altered.
- [ ] New Yard / erase is explicit, confirmed, scoped to the selected slot and cannot silently wipe another slot.
- [ ] App private data backup/device-transfer behavior matches the manifest and privacy policy; export is the documented manual backup path.
- [ ] Offline earnings clock handles clock rollback, timezone/day boundary, long absence cap and exactly-once claim.

## P0 — Android shell, lifecycle and device behavior

- [ ] Fresh install launches into bundled assets; no blank screen, remote dependency, network requirement or stuck splash.
- [ ] Landscape/sensorLandscape behavior, rotation/config changes, cutouts, gesture bars, edge-to-edge insets and safe areas are correct.
- [ ] Android back behavior is deterministic: close top sheet → pause → leave-yard confirmation; no accidental exit or trap.
- [ ] Pause/resume, screen lock, notification shade, app switch, incoming call interruption and process recreation restore correctly.
- [ ] WebView renderer crash recovery works and does not duplicate saves, payouts, audio or billing callbacks.
- [ ] Hardware acceleration, WebView version compatibility, asset loading and JS/native bridge errors are monitored.
- [ ] No unintended permission prompt; haptics permission is limited to VIBRATE.
- [ ] Minimum supported API 24 and target API 36 compatibility reviewed against actual supported device fleet.
- [ ] Test on a modern Samsung Galaxy S24-class phone and at least one genuinely lower-end supported Android device.
- [ ] Install/update/uninstall/reinstall and upgrade-over-existing-install flows are tested using appropriate disposable and signed builds.
- [ ] Verify Play-delivered install/splits from the test track after upload; sideload alone does not prove Play delivery.

## P0 — Touch UX, accessibility and localization

- [ ] All controls usable one-handed where appropriate; touch targets meet the project's 44 px minimum and do not overlap.
- [ ] Joystick, drag, tap, hold, multi-touch and simultaneous UI/gameplay inputs do not stick or leak across screens.
- [ ] Text fits small landscape screens and system font scaling; no clipped labels, tooltips, modal buttons or keyboard overlap.
- [ ] Contrast, focus/selection states, color-blind shape/symbol cues, high-contrast HUD and reduced-motion settings work.
- [ ] Audio, SFX, music, mute, volume, haptics and lifecycle pause/resume obey user settings.
- [ ] English and Spanish coverage is complete for menus, HUD, machine sheets, tutorials, toasts, jobs, achievements, errors, billing and policy copy.
- [ ] No raw untranslated keys, mixed-language sentences, truncated Spanish, or English-only error fallback.
- [ ] 844×390 mobile landscape screenshot/walkthrough and representative desktop/browser viewport reviewed; desktop is not a substitute for device acceptance.
- [ ] Loading, empty, offline, error, unavailable-price, pending-purchase and recovery states are legible and actionable.

## P0 — Performance, stability and thermal behavior

- [ ] At least 15-minute representative play session on both modern and low-end devices, then extended soak session before freeze.
- [ ] Record average FPS and 1% lows/frame pacing, peak RAM, thermal throttling, battery drain, load times and WebView renderer resets.
- [ ] Low graphics / 30 FPS mode remains playable; quality changes actually reduce GPU/CPU load and persist.
- [ ] No runaway Three.js objects, geometry/material/texture leaks, event listeners, timers, animation loops or audio nodes after scene/screen transitions.
- [ ] Particle/event queues and physics work remain bounded during long sessions and repeated machine cycles.
- [ ] No ANRs, crashes, black frames, audio glitches, stuck controls, severe stutters or thermal shutdown.
- [ ] Performance budgets documented and measured on named devices/builds; no unsupported performance claims.

## P0 — Billing and entitlement correctness

- [ ] Product ID is exactly `yard_owner_pass`, one-time non-consumable; price is configured in Play Console and matches listing screenshot/copy.
- [ ] UI displays only Play's localized `formattedPrice`; buy action stays disabled until Play returns a valid price.
- [ ] Product details unavailable, offline, Play Store missing/outdated and billing service errors fail closed with helpful copy.
- [ ] Successful purchase unlocks only after Play confirms ownership; pending, cancelled, failed and unacknowledged states never unlock early.
- [ ] Acknowledge exactly once; restore/query after relaunch, reinstall and second device works.
- [ ] Refund/revocation removes entitlement on authoritative refresh; cached offline entitlement behavior matches documented policy.
- [ ] Billing client connection/reconnect, callbacks after Activity destruction, duplicate callbacks and lifecycle teardown are safe.
- [ ] Test purchase, pending/slow card, cancellation, refund, restore and airplane mode using license testers.
- [ ] Optional pass does not gate the core career; no ads, subscriptions, energy gates, external payment links or pay-to-win claims are introduced.
- [ ] Do not change product ID or pricing without checking irreversible Play Console constraints and screenshot consistency.

## P0 — Security, privacy and data safety

- [ ] Threat review of WebView: bundled local origin only, remote navigation blocked, JS bridge callable only from trusted bundled content.
- [ ] Validate all imported saves and user-entered text; no script injection, unsafe HTML, arbitrary URL loading or path traversal.
- [ ] No embedded credentials, API keys, debug endpoints, test purchase bypasses, hidden premium query flags or production debug menus.
- [ ] No analytics, ads, crash SDK, account backend or developer-operated gameplay server unless privacy/policy docs are re-audited first.
- [ ] Confirm Billing is the only network-facing SDK and the merged manifest matches documented permissions.
- [ ] Review privacy policy live English and Spanish URLs, in-app copies, last-updated date, developer identity and support contact for consistency.
- [ ] Review Data Safety answers against final AAB behavior and current Google guidance; current worksheet declares Purchase history collected/not shared via Play Billing. Walter enters/submits Console answers.
- [ ] Confirm no access to card/bank credentials; no misleading claim that purchase history is developer-side stored or deleted.
- [ ] Review target audience 13+, IARC answers, no ads, no gambling/simulated gambling, no user interaction/UGC, no location, no real-money earnings.
- [ ] Data deletion wording accurately distinguishes local save erasure from Google Play purchase records.
- [ ] No PII in diagnostics, tester feedback exports, analytics or crash artifacts.

## P0 — Store listing, creative assets and policy truth

- [ ] App name, short description, full description, category/tags, contact and privacy URL meet current Play limits and accurately describe the candidate build.
- [ ] English and Spanish listing text reviewed for accuracy, grammar and character limits.
- [x] Repository listing-asset dimensions, file sizes, count and alpha checks pass; human screenshot authenticity/relevance review remains open.
- [ ] Genuine screenshots are captured from the final candidate or Play test-track build; all pictured features exist and are reachable.
- [ ] Screenshot 04 price claim matches the live product price; if not, retake it. No fabricated or outdated $4.99 pricing.
- [ ] Screenshots do not imply real-money earnings, unsupported gamepad/controller support, online multiplayer, features not shipped or misleading device compatibility.
- [ ] Feature graphic, icon and screenshots are legible on small screens and do not use prohibited promotional claims.
- [ ] Content rating answers match actual gameplay; no violence to people/animals, gambling, user chat or shared UGC.
- [ ] Asset provenance ledger covers every model, texture, font, sound, music track, icon and tool-generated asset; licenses allow commercial distribution and required attribution is present.
- [ ] No GPL/AGPL, CC-BY-NC, CC-BY-ND or unlicensed assets shipped; retain source/license evidence and attribution text.
- [ ] Store listing checker, privacy checker and asset checker pass on the exact candidate.

## P0 — Closed test setup (Walter gate; prepare, do not launch)

- [ ] Walter confirms the outstanding email prerequisites are complete.
- [ ] Confirm developer account type and 12-tester / 14-continuous-day requirement shown by the account's current Play Console.
- [ ] Create/select tester Google Group or email list with at least 12 reachable testers plus a few reserves.
- [ ] Verify tester eligibility, Google account addresses, opt-in access and ability to install the test.
- [ ] Prepare concise tester instructions, install link message, consent/expectations and support contact.
- [ ] Create structured feedback form/inbox: device/model, Android version, build version, steps to reproduce, expected/actual, severity, screenshot/video attachment, save-loss/crash flag.
- [ ] Define daily check-in cadence and bug triage severity: blocker / critical / major / minor / suggestion.
- [ ] Define test scenarios: onboarding, core loop, all machinery, economy, save/reload, offline, lifecycle, performance, billing test cards, accessibility, Spanish and low-end device.
- [ ] Freeze candidate scope; only blocker/critical fixes during the 14-day window, with a new build only when justified.
- [ ] Record exact start timestamp after Play confirms at least 12 testers opted in; track 14 continuous days and any drop below required tester count.
- [ ] Do not start clock, publish track, or submit Console forms without Walter's explicit go-ahead.
- [ ] Do not request production access until the required test period is complete and feedback questions/evidence are ready.

## P0 — Tester operations and feedback

- [ ] Provide a one-page install/update/uninstall and known-issues guide.
- [ ] Explain save export before testing and warn that test builds/saves may change; do not ask testers to share personal data.
- [ ] Ask testers to complete a short daily core-loop task and a rotating deep-test task.
- [ ] Capture crashes, ANRs, stuck states, progression blocks, billing errors and device-specific performance separately.
- [ ] Deduplicate reports and link each actionable report to a GitHub issue and fix commit.
- [ ] Track tester participation and opt-in status without collecting unnecessary PII.
- [ ] Check Play pre-launch report and Android vitals after upload; triage findings by severity.
- [ ] Maintain known issues, resolved issues, fixed-build version and retest evidence.
- [ ] Keep test build changes auditable; preserve old artifact, commit SHA, mapping and release notes.
- [ ] Close the test only after the required continuous period and Walter confirms the evidence.

## P0 — Backup, recovery, costs and release rollback

- [ ] Backup source repository, release artifacts, R8 mapping, signing-certificate fingerprint and store assets to a second location.
- [ ] Verify backups by restoring into a clean workspace; record date and result.
- [ ] Upload key stays in Walter's custody; never paste it into chat, commit it, or put it in a board/report.
- [ ] Record all services, SDKs, paid plans, renewal dates, asset costs and license obligations; free-only default.
- [ ] No paid service, subscription, trial or billing change without Walter's prior approval.
- [ ] Rollback plan names previous accepted SHA, prior Play track artifact, safe version-code strategy, source revert and any data migration constraints.
- [ ] Ensure save migrations remain backward compatible; do not assume app rollback can reverse a save migration.
- [ ] Define emergency response for crash/ANR spike, corrupted save, purchase entitlement error, privacy incident or policy rejection.

## P1 — Documentation and support

- [ ] README install/build/test/release instructions match current repo.
- [ ] Architecture map covers React/Three scene, simulation/store, IndexedDB/localStorage, Kotlin bridge, BillingClient and asset pipeline.
- [ ] Changelog groups shipped changes by version; unreleased changes are not presented as already live.
- [ ] Known issues and troubleshooting cover black screen, low FPS, missing WebView assets, restore purchases, save import/export and offline mode.
- [ ] Support email and privacy contact are monitored and consistent across policy/listing.
- [ ] Tester-facing instructions avoid asking for passwords, payment credentials, keystores or unnecessary personal information.

## P1 — Post-test production readiness (not part of starting closed test)

- [ ] Review 14-day tester feedback and Play pre-launch report; fix all blockers/critical issues and retest.
- [ ] Walter creates/custodies upload key and securely configures the four GitHub Actions secrets: `KEYSTORE_BASE64`, `STORE_PASSWORD`, `KEY_PASSWORD`, `UPLOAD_CERT_SHA256`.
- [ ] Verify production-signed AAB signer matches Walter-confirmed upload certificate fingerprint.
- [ ] Walter accepts Play App Signing on first upload and verifies package ID/version code.
- [ ] Complete Console declarations, product configuration, store listing and required production-access application only when authorized.
- [ ] Stage production rollout, monitor crash/ANR vitals and support inbox, and define pause/rollback thresholds.

## Current Walter gates

1. A couple of outstanding emails before testing can begin — Walter to confirm completion.
2. Physical-device acceptance on the primary and low-end Android devices.
3. Production upload key creation/custody and secure GitHub secret configuration.
4. Play Console app, declarations, product, closed track, tester list and launch authorization.
5. Genuine final-build store screenshots and any Console-side pricing confirmation.

## Work log

| Date | Slice | Result / evidence | Candidate SHA |
|---|---|---|---|
| 2026-12-27 | Initial detailed closed-test readiness audit | Repository and current issue/PR snapshot recorded above; board created before further changes | Latest observed commit: `0e355737afeca3b3177446b7b1086c465f923bd9` |

## Definition of done — closed-test ready

All P0 engineering, gameplay, save, Android, accessibility, performance, billing, security/privacy, store asset and tester-operations items must be verified on one frozen candidate. Exact CI evidence, physical-device acceptance, rollback anchor and tester instructions must be recorded. Walter gates may remain listed but must be completed by Walter before launch. **No status is green merely because documentation says it should be.**


## Verified execution update — 2026-12-27 19:43 UTC

### Current main CI — PASS

Exact main HEAD at this check: `48212a0c2cac639445d8c0d4b19c2f2c79ddcaec`.

- [CI run 52161423690](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52161423690) completed **success** on this exact SHA.
- Web job: listing checker passed; privacy-policy checker passed; `npm ci` passed; npm audit reported **0 high / 0 critical**; Vitest **47 test files / 565 tests passed**; `npm run build` passed.
- Android job: Kotlin compile passed; `:app:testDebugUnitTest` passed as a Gradle **FROM-CACHE** task (not freshly executed in this run). The job completed successfully. Fresh Android JVM execution remains desirable before a release candidate.
- This was the regular CI workflow, **not** the Android release workflow. It did not produce a production-signed AAB, prove R8 release packaging, or replace physical-device acceptance.
- Store checker confirmed both English and Spanish listing lengths within limits; icon 512×512, feature graphic 1024×500 and seven 1920×1080 images were present and passed file-size/alpha checks. These are repository asset checks, not a human review of final screenshots on a device.
- Privacy checker returned OK for required disclosures. Live policy URL and Play Console fields still require a current external/Console recheck.

### Open PR triage — do not merge yet

All five observed PRs are mergeable at GitHub metadata level but are based on the older main SHA `ba69e1c093976a08eef888a1b5d412935065bcd6`, not current main. Their web jobs fail on the same test in `web/src/sim/__tests__/prestigeAndChallenge.test.ts:235`:

`every scale sale pays the legacy percentage` — expected 45.08, received 44.45 (difference 0.63). Each PR's Android compile/JVM job reports success; web test failure prevents build completion. The exact current main CI above passes all 565 tests, so these PR branches are stale relative to a subsequent mainline fix; do not “fix” the test by weakening its assertion.

| PR | Change | Observed validation | Decision |
|---|---|---|---|
| [#140](https://github.com/mindoblivion/ScrapYard-Simulator/pull/140) | lucide-react 0.469.0 → 1.95.0 (major) | Web red on stale-base test; Android green | HOLD; major icon-library change needs updated-branch CI and UI review |
| [#139](https://github.com/mindoblivion/ScrapYard-Simulator/pull/139) | Three 0.187 → 0.188, Rapier 0.12 → 0.21, TypeScript/Vite and related group | Web red on stale-base test; Android green | HOLD; includes Rapier major runtime change, full physics/gameplay regression required |
| [#138](https://github.com/mindoblivion/ScrapYard-Simulator/pull/138) | AndroidX core-ktx 1.18 → 1.20 | Web red on stale-base test; Android green | HOLD; refresh against current main and rerun full CI |
| [#137](https://github.com/mindoblivion/ScrapYard-Simulator/pull/137) | AndroidX fragment-ktx 1.9.1 → 1.9.2 | Web red on stale-base test; Android green | HOLD; refresh against current main and rerun full CI |
| [#136](https://github.com/mindoblivion/ScrapYard-Simulator/pull/136) | actions/checkout v4 → v7 | Web red on stale-base test; Android green | HOLD; workflow compatibility and full CI after refresh |

The connector used for this pass can inspect PRs and commit contents but does not provide a safe PR-branch update/rebase operation. No PR was merged, force-updated, or closed. Rebase/update each branch through GitHub's supported update-branch action, then rerun checks; if a branch still fails, diagnose its own diff before merging.

### Immediate ranked work

1. **P0 / EXECUTE:** refresh the five dependency branches against current main (or recreate minimal dependency PRs from current main), then require green web + Android CI. Prioritize small AndroidX patches; defer major Rapier and icon-library changes unless necessary.
2. **P0 / EXECUTE:** inspect current main's passing daily-challenge/legacy payout logic and preserve the regression fix that makes the test suite green.
3. **P0 / PREP:** run the Android release workflow without production secrets only as a clearly labelled disposable rehearsal; capture current version metadata, R8 mapping, AAB signature/16 KB checks and artifact names. Never upload a throwaway-key artifact to Play.
4. **P0 / WALTER GATE:** physical device acceptance, signing key custody, Console values, tester list and the outstanding email prerequisites.

### Work log

| Date | Slice | Result / evidence | Candidate SHA |
|---|---|---|---|
| 2026-12-27 | Initial detailed closed-test readiness audit | Board committed to main | `48212a0c2cac639445d8c0d4b19c2f2c79ddcaec` |
| 2026-12-27 | Main CI and open-PR failure analysis | CI run 52161423690 passed: 47 files / 565 web tests; web build and policy/listing checks passed; Android compile and cached JVM test task passed. Five stale PR branches held due web test failure. | `48212a0c2cac639445d8c0d4b19c2f2c79ddcaec` |


## Google Play requirements rechecked — 2026-12-27

These requirements were checked against Google's current official help pages during this pass:

- **Closed test:** for a personal developer account created after Nov 13, 2023, at least **12 testers must remain opted in continuously for at least 14 days**. The requirement is checked when applying for production access; if a tester opts out and later opts back in, their 14-day continuous period restarts. Google may require more testing if tester engagement is insufficient or the test falls below the required group size. This is a continuous opt-in requirement, not a rule that each tester must play every day. Source: [Google Play — testing requirements for new personal developer accounts](https://support.google.com/googleplay/android-developer/answer/14151465).
- **Target API:** new apps and app updates must target Android 16 / API 36 or higher from Aug 31, 2026. The current app module declares `targetSdk = 36`, so the source setting meets the published baseline; final merged AAB and Play Console validation remain required. Source: [Google Play — Target API Level Policy](https://support.google.com/googleplay/android-developer/answer/16561298).
- **Data Safety:** Google requires the Data Safety form for apps published on closed, open or production tracks; internal-only testing is exempt. Declarations must account for third-party SDK behavior. The current worksheet's Billing / Purchase history decision must be checked against the final AAB and the exact current Console questionnaire before Walter submits it. Sources: [Google Play — Data safety section](https://support.google.com/googleplay/android-developer/answer/10787469) and [Google Play — Data types](https://support.google.com/googleplay/answer/11416267).
- **Payments:** digital goods sold in a Play-distributed app generally must use Google Play Billing unless a documented policy exception applies. The Yard Owner Pass currently uses Play Billing; no external payment path should be added. Source: [Google Play — Payments policy](https://support.google.com/googleplay/android-developer/answer/10281818).

### Clarification for the tester plan

Recruit 12 committed testers **plus reserves**. Give them a clear install and feedback guide and ask them to exercise the game regularly; however, the formal 14-day rule is continuous opt-in. Track opt-in continuity and engagement separately. Do not assume the clock has started until the Play Console track and opted-in tester status are visible and Walter approves the launch.

### Documentation links and latest docs-only commits

- README now links directly to this board: commit `32ac453b0bf6ac1ca63f49baa3e1306dd9b3e08c`.
- `play/RELEASE_CHECKLIST.md` now points readers to this live board and labels its Dec 17 notes as historical: commit `7510d78e2f0439ead7d3b57a5283a2a016b9069c`.
- The successful source/policy CI evidence remains run [52161423690](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52161423690) on SHA `48212a0c2cac639445d8c0d4b19c2f2c79ddcaec`; subsequent changes in this pass are documentation-only and still require their triggered CI to finish.


## Tester operations artifact prepared — 2026-12-27

Created [CLOSED_TEST_FIELD_KIT.md](CLOSED_TEST_FIELD_KIT.md) with:
- Tester instructions for joining the Play track and remaining opted in.
- A 14-slot roster/continuity log using tester IDs rather than email addresses.
- A suggested day-by-day scenario rotation covering install, core gameplay, each machine, progression, saves, lifecycle, offline play, accessibility, Spanish, low-end performance and billing.
- A copy-ready privacy-conscious bug report template and severity definitions.
- Daily release-lead checklist, retest rules and test exit criteria.

This is **PREPARED**, not launched. It contains no tester emails and no Play Console state. Walter fills the roster privately and only after authorizing the test.


## Engineering and release rehearsal update — 2026-12-27 19:51 UTC

### Current repository state

- Latest `main` HEAD: `15a4ee9a573f1911f5278503e56e81681a968451`.
- Latest CI on that exact HEAD: [run 52162194045](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52162194045) **SUCCESS**.
- Web job: listing checker and English/Spanish privacy checker passed; npm audit **0 high / 0 critical**; **47 test files / 565 tests passed**; production web build passed.
- Android job: Kotlin compile and `:app:testDebugUnitTest` passed. On the latest docs-only SHA the test task was satisfied from Gradle cache; on the source-fix SHA below, the Android unit test task was actually executed and passed.
- Latest Android release rehearsal: [run 52161968871](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52161968871) **SUCCESS** on source SHA `95cdd78617cb7cbffdc19cdf1dd1c21fe93aa95e`.
  - All four signing secrets were absent. Production-key decode and production AAB build were skipped.
  - CI generated a temporary throwaway key, built the minified release rehearsal, verified AAB signature and 16 KB page-size alignment, and verified R8 preserved all JS bridge methods and Play Billing classes.
  - Uploaded artifacts are explicitly non-production: `scrapyard-release-rehearsal-NOT-FOR-PLAY-253` (8.63 MB), `scrapyard-r8-mapping-253` (1.29 MB), and `scrapyard-debug-apk-253` (18.64 MB). They expire 2027-03-27. **Do not upload or distribute the throwaway-key APK/AAB.** The workflow skipped the Play AAB upload.
  - Non-blocking compiler warning remains: BillingManager reads deprecated `Purchase.products`; schedule API cleanup only after checking the supported Billing Library replacement.
- This verifies the release packaging pipeline with a disposable key. It does not verify production signing, Play-delivered installation, live Console values, or a physical device.

### Security hardening completed

- Commit `e6a8c05519cd5832286ecf557a004b5d41b535b8` blocks all non-bundled WebView subresource requests with HTTP 403 and returns 404 for unknown local-origin paths. Previously, external page navigation was blocked but external subresource requests could still fall through to WebView networking.
- Commit `95cdd78617cb7cbffdc19cdf1dd1c21fe93aa95e` adds unit coverage for the exact trusted origin: HTTPS + `appassets.androidplatform.net` + default/443 port; HTTP, other hosts, suffix-spoofed hosts and non-standard ports are rejected.
- CI run 52161968879 passed on the source-fix SHA: web 565/565, Android Kotlin compile, and Android JVM tests executed successfully. The release rehearsal above also passed on that SHA.

### Policy, privacy and provenance cleanup

- `web/ASSETS_LICENSES.md` now matches `web/package-lock.json`: 113 locked packages; 22 non-dev entries (20 MIT, 1 ISC, 1 BSD-3-Clause) and 91 dev-only entries (53 MIT, 24 Apache-2.0, 12 MPL-2.0, 1 BSD-3-Clause, 1 ISC). No GPL, CC-BY-NC, CC-BY-ND or MPL package is in the non-dev closure. In-app About lists the correct license families.
- `README.md` now states the actual build baseline: `compileSdk 37.1`, `targetSdk 36`.
- Local English and Spanish privacy-policy dates now match the public policy repository's Dec 18, 2026 pages. The privacy repository's latest observed Pages deployment (Dec 18, run 29) succeeded. The web viewer could not load the public URLs during this audit, so Walter should still open both live URLs in a normal browser before Console submission.
- The current Data Safety worksheet still needs a final comparison against the exact Play-delivered AAB and current Console form; this cannot be closed from repository checks alone.

### Existing gameplay contract issue #119 — disposition

Inspected the current implementation rather than assuming the issue is unfinished:
- Two deterministic mill contracts are generated from day, reputation, refresh salt and active-contract signature.
- Each has a buyer, title, target material, target kilograms, bonus percentage, reputation reward and expiry.
- Sale progress is applied by material grade; completion pays the bonus/reputation once and marks the contract complete. Completed contracts are skipped on later sales.
- Active progress is displayed in the HUD `ObjectiveTracker`; the end-of-day settlement displays the contracts-completed count.
- Contracts are part of the save schema; tests cover payout, reputation, over-delivery, crushed-shell quality weighting, deterministic generation and legacy migration.
- Remaining gap: the settlement card does not itemize each completed contract's bonus, and the current deterministic-generation test is not a full multi-day throughput simulation proving every target is comfortably achievable at each reputation band.

**Decision:** this is not a closed-test blocker because the contract loop is already present and tested. Do not expand the feature or change the economy during the pre-test freeze. Keep issue #119 open as a post-test polish/validation candidate; closing it requires Walter approval.

### Dependency PR reclassification

- PR #136's `actions/checkout@v7` change is already present on current `main` in both `.github/workflows/ci.yml` and `.github/workflows/android-release.yml`. It is a superseded close candidate; do not merge duplicate workflow changes. Leave it open until Walter approves closure.
- PRs #137 and #138 still contain AndroidX patch updates, but their branches are stale and their CI web tests fail on the old-base legacy-sale test. Refresh against current main, rerun CI, then review.
- PR #139 includes Rapier 0.12 → 0.21 and other grouped major/tooling changes; defer until after closed testing unless a concrete blocker requires it.
- PR #140 includes lucide-react 0.469 → 1.95 major change; defer until after closed testing unless required. No dependency PR has been merged.

### Remaining ranked work and gates

1. **PREP / repo-side:** complete a final source audit of all machine lifecycle flows, economy/accounting and save migrations; only make additional code changes for reproduced defects or missing test coverage.
2. **PREP / release:** capture the exact final candidate SHA, versionName/versionCode and production AAB metadata after a Walter-authorized signed build. Current run 253 is a disposable rehearsal only.
3. **WALTER GATE:** physical-device walkthrough and screenshots on a modern Samsung-class device and a lower-end Android device; inspect 844×390 layout, touch, rotation, lifecycle, 15-minute performance/thermal behavior, and real Play-delivered install.
4. **WALTER GATE:** open English and Spanish live privacy URLs in a browser; verify developer contact, policy date and Console declarations.
5. **WALTER GATE:** finish outstanding emails, confirm developer-account type and current Play Console tester requirement, add 12 committed testers plus reserves, then explicitly authorize the closed-track publication. Do not start the 14-day clock before that approval.
6. **WALTER GATE:** create/custody the production upload key and configure secrets only when Walter is ready to upload the test candidate.

### Work log

| Date | Slice | Result / evidence | Candidate SHA |
|---|---|---|---|
| 2026-12-27 | WebView origin hardening + Android unit coverage | Exact bundled origin enforced for navigation and subresources; tests added; CI and release rehearsal passed | `95cdd78617cb7cbffdc19cdf1dd1c21fe93aa95e` |
| 2026-12-27 | Latest main CI and release rehearsal | CI 52162194045 green on current main; release rehearsal 52161968871 green, 16 KB check + R8 bridge verification passed; no production signing or Play upload | `15a4ee9a573f1911f5278503e56e81681a968451` |


## Additional Play metadata risk identified — Walter decision

The public privacy pages currently identify the developer as **“Phatass.”** The actual Play Console developer display name has not been verified. Google's Metadata policy explicitly includes the developer name among app metadata and prohibits inappropriate metadata; its examples include profane or vulgar language. This is a **potential review risk, not a confirmed rejection**: Google makes the final contextual decision, and this audit cannot see the account's current public developer name.

- [ ] Walter confirms the exact Play Console developer display name.
- [ ] If it uses “Phatass” or another term that could be read as vulgar, choose a neutral publisher/brand name before closed-test listing review and update the privacy pages/contact identity consistently.
- [ ] Do not change the developer name or public policy identity without Walter's approval.

Official source: [Google Play Metadata policy](https://support.google.com/googleplay/android-developer/answer/9898842).


## Final documentation and listing-truth pass — 2026-12-27

- Corrected the English and Spanish store descriptions: they now say the **core career** is offline and distinguish the absence of energy timers / real-world wait gates from the game's actual in-shift clock and contract deadlines. The previous broad claim “No timers” was too absolute.
- Updated the listing notes to reflect the privacy repository's Dec 18 Pages deployment, while keeping a live-browser availability/content check as a Walter gate.
- Latest main CI after these listing changes: [run 52162651139](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52162651139) **SUCCESS** on `a8d11f3b21843a0b3b753bfb314de1031c663cb3`: listing/privacy checkers, npm audit, 47/565 web tests, Vite build, Android Kotlin compile and Android JVM unit-test task all passed.
- The current main branch is a validated source baseline. It is **not** a production-signed, Play-uploaded, physical-device-accepted test candidate.

## Board status at close of this remote work pass

**Coverage:** the readiness board and tester field kit are created and linked from the README and release checklist.

**Repo-executable work completed:** source security fix and Android test, current web and Android CI, release packaging rehearsal with throwaway key, R8/16 KB checks, lockfile license refresh, Android SDK documentation correction, privacy date synchronization, and store-copy truth correction.

**Still open by design:** device verification, live policy URL confirmation, exact Play Console developer name / declarations / product price, final production signing, tester opt-in list, the outstanding emails, and Walter's authorization to publish the closed test. These cannot be honestly marked complete by repository automation.


## Rollback, backup and cost controls prepared

- There is **no Play closed-test AAB or uploaded versionCode from this work pass**, so no Play rollback artifact exists yet. The rehearsal artifact with versionCode 253 is throwaway-key / NOT-FOR-PLAY and must never be used as a rollback or upload candidate.
- Before the first Walter-authorized closed-test upload, record: source SHA, versionName, versionCode, AAB SHA-256, upload-certificate SHA-256, R8 mapping artifact, Play track and upload timestamp. Preserve the previous accepted AAB and mapping.
- If a test build is defective, stop promoting it and prepare a hotfix from the last known-good source with a **higher** versionCode; do not attempt to downgrade Play-delivered installs. Preserve tester saves. If a schema migration is forward-only, fix forward rather than reverting to code that cannot read the migrated save.
- For save-related incidents, ask testers to export a backup before any repair; never instruct testers to clear storage as a first response. Keep a known-good source SHA and a separate copy of release artifacts.
- This pass introduced no paid services, paid assets, subscriptions, card trials or external API dependencies. GitHub Actions CI consumed runner minutes; account billing/quota state is not visible here and remains Walter's account-level check. No signing secrets or Play Console values were created or changed.

## Latest board revision verification

- Board revision `46434c0f3b87478e8ede933b91fa31dae90d1b68` passed [CI run 52162809233](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52162809233) on the exact board commit: web and Android jobs both **SUCCESS**.
- The latest verified source baseline remains `a8d11f3b21843a0b3b753bfb314de1031c663cb3`; the later board commit changes documentation only.


## Continued pre-test freeze audit — December 27, 2026

### Fresh repository pin

- Main HEAD at start of this slice: `842239f3d9155850bcbdf0e75b5d960e0942d822`.
- New test/documentation commits in this slice advanced main to `0c79c30c079662434e86cf3e6b4d9fdc84eedc2c`.
- Latest CI run for the final board/documentation SHA: [52163751712](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52163751712), still pending at the time this board update was written. Earlier runs on intermediate commits were superseded/cancelled by newer pushes; do not count cancelled runs as a pass.
- Android release workflow run 155 [52163671603](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52163671603) was triggered by the test-file push and was still running. It uses the workflow's disposable-key path because production signing secrets are absent. Do not treat its output as a Play candidate.
- Latest open PR inventory remains #136–#140. Their recorded base SHA is `ba69e1c093976a08eef888a1b5d412935065bcd6`, far behind current main. No PR was merged. #136 duplicates the already-present checkout v7 workflow change; #137/#138 are small AndroidX patches but stale; #139/#140 are web dependency updates, with #140 a major lucide-react upgrade. Refresh/retest before considering any of them.

### Android shell and WebView review — source inspection

- Manifest explicitly declares only `VIBRATE`; `allowBackup=false`; fixed `sensorLandscape`; no location, camera, microphone, contacts or broad-storage permission is declared. Play Billing contributes its expected merged network/billing permissions. The merged release manifest still needs inspection from the exact candidate artifact.
- MainActivity sends host pause/resume events to the game and pauses/resumes the WebView. On resume it refreshes owned purchases from Play.
- WebView renderer death drops the dead view and recreates it, with a three-recovery ceiling. This is source-reviewed only; process death, renderer crash, background/resume and force-stop still require physical-device execution.
- The trusted-origin rule is exact HTTPS + `appassets.androidplatform.net` + allowed port. Navigation and subresource requests are blocked off-origin; unknown local paths return 404. The Android unit tests for this guard passed on the earlier source-fix CI run.
- No remote game analytics, remote gameplay endpoint or third-party network SDK was identified in the inspected Android shell. This is not a substitute for inspecting the final merged manifest and exact shipped dependency closure.

### Billing and save-system review — source inspection

- Billing grants only `PURCHASED`, never `PENDING`; checks `yard_owner_pass`; acknowledges unacknowledged purchases; refreshes authoritative ownership on resume/restore; and uses a generation guard to prevent an older empty restore query from revoking a newer confirmed purchase.
- Billing code inspection is not a Play license-tester purchase/refund/slow-card test. That remains open until a signed build and Play license-test environment exist.
- Save schema is version 11. The current save system uses IndexedDB A/B rotation, localStorage current/previous fallback copies, serialized save/erase operations, checksums, sanitization and backup recovery selection.
- These mechanisms are source-reviewed, not yet proven by the full physical-device fault matrix: quota exhaustion, blocked storage, interrupted writes, force-stop, process death, corrupted copies, export/import and migration idempotency must be executed against disposable profiles on devices.

### GLB equipment readiness wording corrected

- Blender equipment wiring was explicitly approved on Dec 26, 2026; `GLB_MACHINES_ENABLED` is intentionally `true`. The renderer keeps procedural stations visible until each GLB has loaded and fitted, and leaves the procedural station as fallback on load failure or invalid bounds.
- Two stale test descriptions incorrectly said GLB machines “stay off.” Updated the test names to match the actual approved state and fallback behavior. No model enablement or gameplay behavior was changed.
- Device performance acceptance remains open: staggered loading and graphics-tier visibility are source-level safeguards, not proof of stable FPS, memory or thermals on the low-end phone.

### Documentation refreshed

- `play/RELEASE_CHECKLIST.md` now points to the current CI/release evidence, records the latest prior successful disposable rehearsal (run 153 / versionCode 253), and corrects `compileSdk` to 37.1 while retaining `targetSdk` 36.
- `play/DEVICE-ACCEPTANCE.md` now clearly states that no physical-device results have been recorded, separates current main CI from the older disposable release rehearsal, and lists the open modern/low-end/Play-delivered device gates.
- The latest release rehearsal may advance after this update; always check the latest workflow run and never infer the last uploaded Play versionCode from CI run numbers.

### Current next slice

1. Wait for CI on exact main SHA `0c79c30c079662434e86cf3e6b4d9fdc84eedc2c` and Android release rehearsal run 155 to settle; record actual conclusions and artifact identity.
2. Continue source audit of the gameplay loop, accounting/mass conservation and migration idempotency. Only fix reproduced correctness defects or missing deterministic tests; do not add optional features during freeze.
3. Keep all physical-device, Play Console, signing, email and tester gates with Walter.


## Final remote-work pass — December 27, 2026, 20:16 UTC

### Exact current main verification

- Validated application source SHA: `4b640bd16271cf7a3d7afc561f3f09545be8d0ae`. The current main HEAD is documentation-only revision `761b64fafd59d668d7280a61520dee0f670990b1`; its CI [run 52165686820](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52165686820) also passed.
- Main CI [run 52165125530](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52165125530): **SUCCESS** on this exact SHA.
  - Web: **50 test files / 614 tests passed**.
  - TypeScript project checks and production Vite build passed.
  - English/Spanish listing and privacy checkers passed.
  - Dependency audit: **0 high / 0 critical**.
  - Android Kotlin compilation and JVM unit-test task passed.
- Web + Android asset CI [run 52165125458](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52165125458): **SUCCESS** on the same SHA; simulation/progression tests, type-check/build and Android WebView asset build passed.
- Android release rehearsal [run 52165125551](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52165125551): **SUCCESS** on the same SHA, versionName `2.0`, versionCode `263`.
  - Disposable-key release build, AAB signature integrity, R8 bridge/Billing preservation and 16 KB native-library alignment passed.
  - Four production signing secrets were absent. Production-signed AAB/APK and Play AAB upload were skipped.
  - Artifacts: `scrapyard-release-rehearsal-NOT-FOR-PLAY-263` (8.64 MB), `scrapyard-debug-apk-263` (18.64 MB), `scrapyard-r8-mapping-263` (1.29 MB). Expiry: 2027-03-27. Never upload or distribute the throwaway-key AAB/APK.
- This is the strongest current automated source/release-rehearsal baseline. It is **not** a production-signed Play candidate and has not passed physical-device acceptance.

### Yard Hands feature audit and scope gate

Yard Hands is now present on `main`. It expands the earlier single hired hand into up to three named hands (Moss, Tilda, Rook), with escalating hire fees ($900 / $1,600 / $2,500), per-shift wages ($55 / $70 / $85), and three assignments:
- Conveyor: one piece per hand every 6.4 seconds; conveyor rates stack.
- Scale Runner: moves one sorted piece per 12 seconds per runner, capped at eight pieces on the scale. The player still makes the sale.
- Yard Keeper: restores 4% condition per keeper to each machine at the shift bell.
- Owner's Touch: personally sorted eligible metal earns +25%; crew/conveyor sorting earns +15%. Contamination at or above 5% removes both bonuses.

Automated coverage verifies hiring caps/fees/wages, conveyor throughput, scale cap, upkeep, resale math, contamination restrictions, non-sortable grades, legacy one-hand save migration, multi-hand save/load round trip and timer reset when a new yard or save slot is loaded. Assignment touch targets are now 44 px.

**Scope decision APPROVED (December 27, 2026):** keep the existing Yard Hands implementation in the first closed-test candidate. Do not add employee-management features before tester feedback. This approval covers the current implemented scope only; physical-device acceptance remains open.

### Failures encountered and resolved in this pass

- Intermediate CI run 52164362388 / release run 52164362419 failed after Yard Hands tests were added before the corresponding implementation and i18n changes had landed. The implementation was completed in subsequent commits; CI run 52164534872 then passed with 612 tests.
- Intermediate CI run 52165040608 / release run 52165040804 exposed three TypeScript strict-null errors in the new save-roundtrip test (`loaded.crew` is optional in the partial restored-state type). Assertions were corrected to use optional chaining in commit `4b640bd16271cf7a3d7afc561f3f09545be8d0ae`; final CI run 52165125530 and release rehearsal 52165125551 passed.
- Added reset logic for module-level conveyor/scale-runner timers at both save hydration and new-yard reset, preventing partial elapsed time from leaking between save slots or fresh yards.
- Updated Yard Hands assignment buttons from 40 px to 44 px minimum height.

### Remaining launch gates — no false completion

1. **Walter device gate:** run the full physical acceptance checklist on a modern Samsung-class phone and a lower-end Android phone; capture genuine screenshots and record touch, rotation, lifecycle, save recovery, FPS, RAM, thermal and 15-minute stability results.
2. **Walter product-scope gate:** decide whether Yard Hands is included in this closed-test candidate.
3. **Walter identity gate:** confirm the exact public Play developer display name. The policy pages currently identify the developer as “Phatass”; this may be a metadata review risk if the Console display name matches. No identity change was made.
4. **Walter privacy/Console gate:** open both live privacy URLs in a normal browser; verify the final AAB's merged manifest and Data Safety answers; confirm target audience, content rating, IAP product ID and USD 4.99 product price against the Console.
5. **Walter signing gate:** create and custody the production upload key; configure secrets only when ready. No key material should be shared in chat.
6. **Walter tester/email gate:** finish the outstanding emails, recruit at least 12 committed opt-in testers plus reserves, and track each tester's opt-in continuity for 14 full days.
7. **Walter publication gate:** only after candidate freeze and explicit approval, publish the closed test. The 14-day clock has not started.

### Next work rule

The repository-side CI, web build, Android compile/unit-test task, asset build and disposable release rehearsal are green on application source SHA `4b640bd16271cf7a3d7afc561f3f09545be8d0ae`. Prior documentation-only revision `761b64fafd59d668d7280a61520dee0f670990b1` also passed CI run 52165686820. This final board/device-document refresh is documentation-only and does not alter the verified application source or release artifact. Stop adding features. Only fix a newly reproduced release blocker or a missing test for an existing critical path. All remaining work is a Walter/device/Console gate listed above.


### Documentation-only verification

- Prior documentation-only revision `761b64fafd59d668d7280a61520dee0f670990b1` passed CI [run 52165686820](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52165686820). The final board/device-document refresh changes documentation only; the verified application source SHA remains `4b640bd16271cf7a3d7afc561f3f09545be8d0ae`.


## Autopilot continuation — 2026-12-27 23:32 UTC

### Fresh live-state pin

- Repository: `mindoblivion/ScrapYard-Simulator`
- `main` at application source SHA `cc29f8a34ace813e6efc2c17804b6e4c8199e3f8`.
- Main CI [run 52188259819](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52188259819): **SUCCESS** on that exact SHA.
- Web: **52 test files / 649 tests passed**, TypeScript `tsc -b` and production Vite build passed.
- Dependency audit: **0 vulnerabilities** (npm ci audit); the explicit audit step returned zero advisory groups.
- Android CI: Kotlin compilation and `testDebugUnitTest` completed successfully.
- Web + Android asset CI [run 52188259732](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52188259732): **SUCCESS** on the same SHA; listing assets and EN/ES privacy-policy audits passed (11 checks, 0 failures).
- Android release rehearsal [run 52188259777](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52188259777): **SUCCESS** on the same SHA, workflow run number 172, versionCode **272**, default versionName from Gradle (2.0).
  - Debug build and Android JVM unit tests passed.
  - Minified release APK/AAB rehearsal signed with a temporary throwaway key passed.
  - AAB signature integrity and all native `.so` 16 KB alignment checks passed.
  - R8 mapping uploaded and JS bridge / Play Billing preservation check passed.
  - Production upload-key secrets: **0/4 present**. Production signing and the production AAB upload were skipped as intended.
  - Artifacts: `scrapyard-debug-apk-272`, `scrapyard-release-rehearsal-NOT-FOR-PLAY-272`, `scrapyard-r8-mapping-272`. The release rehearsal artifact is **NOT FOR PLAY** and cannot update a production-signed install. Artifacts expire March 27, 2027.
- No physical-device acceptance or Play-delivered install has been recorded.

### Regression found and fixed

The first run on the Yard Hands changes exposed a real bug: module-scoped conveyor and scale-runner accumulators survived a new-yard reset, so a newly hired hand could inherit partial work time from the previous yard. The code now resets both accumulators after a requested storage erase succeeds, and also when hydrating or importing a valid save. If storage erase fails, the old yard and its timers remain untouched.

The regression test `clears conveyor and scale-runner partial timers when starting a new yard` now passes. The full suite is green at 649 tests. This is a gameplay fix, not a test relaxation.

### Screenshot / store-asset visual audit

I visually inspected the current Play screenshots in `play/assets/`:

- Screenshots 02, 05, 06 and 07 show the HUD clock as `D1 · 166:xx`.
- Current source sets `SHIFT_DURATION_SECONDS = 240`, and the HUD formats the remaining shift as minutes:seconds. A current fresh yard therefore starts at four minutes, not 166 minutes. These screenshots do not match the current gameplay clock and must be replaced before Play submission.
- Screenshot 01 shows `Owner Pass active`, while screenshot 04 shows the purchase prompt `Get the pass · $4.99`. These are different entitlement states; do not use the active-pass title screenshot as the default/free-player hero image. Re-capture the title screen with the normal base-game state or clearly identify the paid-pass context.
- Screenshot 04 is a US-price capture. The actual price is returned by Google Play and can be localized. Avoid presenting the hard-coded US price as universal across all storefronts; capture the live US display for the US listing or use a price-neutral visual if one asset serves multiple regions.
- The asset dimension/size checker passes, but that only verifies file properties. It does **not** validate semantic accuracy. Re-capture all seven gameplay screenshots from one frozen candidate build and review them on a real device; no mock screenshots or edited clock text.

### Equipment model switch — current code truth

- `GLB_MACHINES_ENABLED = true` on current main.
- A procedural station remains visible until its GLB has loaded and passed bounds validation; 404, load failure or degenerate bounds leave the procedural fallback in place.
- Physical-device visual, interaction and performance acceptance for the Blender GLBs remains open. The release checklist has been corrected to match the actual code state; do not claim device approval from the automated fallback tests.

### Open PR / issue triage

- PRs #136–#140 remain open and unmerged. Their base SHA is stale (`ba69e1c...`) and their status endpoints returned no completed check contexts.
  - #136: `actions/checkout@v7` in web CI only; main still uses checkout v4. Refresh and validate before adopting.
  - #137 / #138: small AndroidX fragment/core version bumps; validate together against current main before merging.
  - #139: grouped web dependency updates including Three.js, Rapier, Vite and TypeScript; defer during the pre-test freeze.
  - #140: lucide-react major version update; defer during the pre-test freeze.
- Issue #119 (yard contract/quiet-period work) remains open. Existing contract progression is present, but its full seeded achieve → settle exactly once → reload acceptance path is not proven end-to-end. Park it until the closed-test feedback pass; no feature expansion before candidate freeze.
- No PR was merged in this pass.

### Remaining ranked work

1. **P0 — Screenshot truth:** re-capture all seven Play screenshots from the current frozen candidate on a physical device; correct the stale 166-minute clock and show the correct free/paid entitlement state.
2. **P0 — Physical acceptance:** modern Samsung-class device and lower-end Android device; controls, machine/GLB fallback, saves, lifecycle, billing, FPS, RAM, heat, crash/ANR and 15-minute sustained run.
3. **P0 — Product scope:** Walter decides whether Yard Hands stays in the closed-test candidate. No additional employee features until decided.
4. **P0 — Live privacy URLs:** open EN and ES URLs in a normal browser and verify content/date/contact; web retrieval did not provide a successful direct page view in this audit.
5. **P0 — Publisher identity:** confirm the actual Play Console developer display name. The policy pages say “Phatass”; Google metadata policy includes developer names and prohibits inappropriate/profane/vulgar metadata. This is a potential review risk, not a confirmed rejection. No identity change was made.
6. **P0 — Console and product:** verify Data Safety, content rating, target audience, IAP `yard_owner_pass`, USD 4.99 US price, localized prices, license testers and merged manifest against the final AAB.
7. **P0 — Signing:** Walter creates and retains the production upload key; secrets are configured only by the owner when ready.
8. **P0 — Email/tester gate:** finish the outstanding emails, confirm account type, recruit at least 12 committed testers plus reserves, and record opt-in timestamps.
9. **P0 — Launch authorization:** Walter explicitly authorizes the closed-track publication. The 14-day clock has not started.

### Policy requirement rechecked

Google's current Help Center still requires eligible new personal developer accounts (created after Nov 13, 2023) to have at least 12 testers opted in continuously for 14 days before applying for production access. Opting out breaks that tester's continuous period; Google also evaluates tester engagement and may require more testing. The 14 days is continuous opt-in, not a requirement that every tester play every day. Source: [Google Play testing requirements](https://support.google.com/googleplay/android-developer/answer/14151465).

### Work state

- **PLACED:** timer-reset gameplay fix and regression coverage are on main.
- **CI-GREEN:** web + Android CI, web/Android asset CI, and disposable release rehearsal on SHA `cc29f8a34ace813e6efc2c17804b6e4c8199e3f8`.
- **PREPARED:** readiness board, 14-slot tester roster/field kit, release checklist and physical-device acceptance matrix.
- **WALTER GATE:** product scope, physical-device verdict, screenshot capture, publisher identity, live privacy URLs, signing, Play Console setup, email completion, tester opt-in and closed-test publication.
- **PARKED:** PRs #136–#140 pending refresh and CI; issue #119 until after test feedback.
- **NOT DONE:** no production-signed AAB, no Play upload, no closed test published, no 14-day clock started.

## Autopilot verification refresh — 2026-12-27 (latest live GitHub check)

- Current `main` tip at the start of this pass: `ab2fbb06a2d5beb792a40b40f414c202f77b866d` (the prior `cc29f8a` application source commit plus the docs-only readiness refresh). The latest observed source fix remains `cc29f8a34ace813e6efc2c17804b6e4c8199e3f8`; no new application code was changed in this pass.
- CI for the exact current `main` tip: [run 52188862739](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52188862739), completed **success** (web and Android compile jobs). The latest application-source CI remains [run 52188259819](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52188259819), 52 test files / 649 tests, TypeScript and production Vite build, Android Kotlin/JVM task, and zero npm vulnerabilities.
- Rechecked open PRs #136–#140. All five still target `main`, but all five were cut from stale base SHA `ba69e1c093976a08eef888a1b5d412935065bcd6`; their latest recorded PR workflow runs are failures. The web failure is the same real scale-sale/Legacy integration mismatch in `prestigeAndChallenge.test.ts:235` (expected 45.08, actual 44.45). Android compile succeeds on the PR runs. Do not merge or weaken the assertion: current main already contains the subsequent fix and passes 649 tests. Rebase/recreate these dependency PRs against current main and rerun CI before reconsidering. #136 checkout v7 and #140 lucide-react 1.x are also unnecessary changes during candidate freeze; #139 is a broad runtime/toolchain group; #137/#138 are narrow AndroidX updates but still require fresh current-base CI.
- Issue [#119](https://github.com/mindoblivion/ScrapYard-Simulator/issues/119) remains open and unchanged since Dec 19. Contract progression is present in source, but seeded achieve → settle exactly once → reload acceptance is not yet demonstrated end-to-end. Keep parked during pre-test freeze unless a release-blocking defect is found.
- **Yard Hands scope decision:** keep the existing Yard Hands implementation in the first closed-test candidate. Do not add employee-management features before feedback. Verify its existing core loop and save/reload behavior on-device; log defects for targeted fixes.
- No production signing, Play Console edits/uploads, closed-test publication, or physical-device acceptance was performed. Existing blockers remain: Walter's outstanding emails, Galaxy S24 + lower-end physical-device run, genuine screenshot recapture (stale `D1 · 166:xx` clock and inconsistent paid/free pass states), publisher display-name decision, live EN/ES privacy URL browser check, production upload-key custody, tester roster and explicit publication authorization.

**Decision for this pass:** source baseline remains frozen and green; Yard Hands is approved in its current scope for the first closed test; stale dependency PRs are held rather than merged; issue #119 remains parked; owner/device/Console gates remain open.


## Live pre-tester audit — December 27, 2026 (authoritative refresh)

- Current `main` tip: `405c1b67575cc3faabab6848fbf288142fe85eee` (documentation-only change). Its CI run [52189608722](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52189608722) completed successfully: web tests/build and Android Kotlin/JVM test tasks passed.
- Latest verified application source remains `cc29f8a34ace813e6efc2c17804b6e4c8199e3f8`; application CI [52188259819](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52188259819) passed with 52 web test files / 649 tests, TypeScript, production Vite build, Android compile/JVM tests and zero npm vulnerabilities. No application code changed in the documentation refresh.
- Yard Hands scope is approved for the first closed test in its existing form. Device acceptance is still required; no employee feature expansion is authorized before feedback.
- Open PRs #136–#140 remain unmerged and are held: their base is stale and prior web checks failed on the historical Legacy/scale-sale integration mismatch. Do not merge until refreshed against current main and green. #139 (broad web dependency group) and #140 (lucide-react major) remain deferred during candidate freeze; #137/#138 need fresh Android validation; #136 checkout v7 is not a release blocker.
- Open issue [#119](https://github.com/mindoblivion/ScrapYard-Simulator/issues/119) remains parked for post-test feedback. The seeded contract completion → settlement exactly once → reload path is not yet demonstrated end-to-end; do not add optional ambience work during freeze.
- Source review confirmed existing automated coverage for Yard Hands hiring, wages, conveyor throughput, scale cap, upkeep, save/load, new-yard timer reset; offline earnings floor/cap/clock rollback/claim-once; save sanitization and malformed machine-state recovery; Billing reducer purchase/pending/refund/restore behavior. This is code/test evidence, not physical acceptance.
- Documentation drift identified and corrected in this refresh: old scope-gate wording is historical, not current; the authoritative Yard Hands decision is approved. Physical device results, genuine screenshots, production signing, live Play Console declarations, privacy URL browser verification, tester roster/email completion and explicit publication authorization remain OPEN.
- No new gameplay defect was proven in this source-only pass. Do not treat static inspection or green CI as a substitute for the Samsung Galaxy S24 + lower-end Android test matrix.
