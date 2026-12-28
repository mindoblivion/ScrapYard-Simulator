# Scrap Yard Simulator — physical Android acceptance

**Status reviewed December 28, 2026: NOT YET DEVICE-VERIFIED.** Latest validated source + test SHA `f330aff3d1e9baf6315937ce1c7ee90e2b30046d` passed [CI run 52326881696](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52326881696): 62 test files / 693 web tests, TypeScript and production Vite build, zero npm vulnerabilities, Android Kotlin compilation and JVM tests. [Web + Android asset CI run 52326881913](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52326881913) passed. [Android release rehearsal run 52325456628](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52326881755) passed packaging/R8/signature/16 KB checks at versionName 2.0 / versionCode 318 using a temporary throwaway key; the artifact is **NOT FOR PLAY**. Production upload-key secrets were absent, so production signing and AAB upload were skipped. Post-merge release run #218 / versionCode 318 passed the throwaway-key rehearsal, signature, R8 and 16 KB checks; the artifact is NOT FOR PLAY. PR #142 and PR #143 are merged. PR #141 was closed as superseded after the current-main diagnostic in PR #146 passed immediate and delayed post-restore cash checks. No physical-device acceptance, Play-delivered install, Billing lifecycle test or tester-device evidence has been recorded.

Package: `com.mindoblivion.scrapyard`  
Purpose: human acceptance before internal/closed-track submission. CI does not replace this test.

**Walter device gate:** no physical phone results, screenshots, FPS/RAM/thermal measurements, Play-delivered installation, or tester-device evidence have been recorded in this board update. Fill the table below only after performing the checks on the named physical device.

## Install and identify the build

- [ ] Run **Actions → Android release build** from `main`.
- [ ] If the production upload key is not configured, use `scrapyard-release-rehearsal-NOT-FOR-PLAY-*` only for disposable minified-build smoke testing. It is signed with a throwaway key and must never be uploaded to Play or used to update a production-signed install.
- [ ] For local release preflight, use the release APK in `scrapyard-release-aab-*` after the production key and certificate fingerprint are configured. The AAB in that artifact is the only Play upload candidate.
- [ ] Record versionName, versionCode and signer SHA-256. Verify the production artifact matches the owner-confirmed upload certificate.
- [ ] After the first internal/closed upload, also install from the Play test track so Play App Signing and Play-delivered splits are tested.

## Device matrix

| Device | Purpose | Record |
|---|---|---|
| Samsung Galaxy S24 | Primary modern-device acceptance | Model, Android version, RAM, build |
| Lower-end supported Android phone | Low-memory / GPU / thermal acceptance | Model, Android version, RAM, GPU, build |

Do not substitute a desktop browser or emulator for the physical touch, thermal, camera-cutout and lifecycle checks.

## Fresh install and first shift

- [ ] Fresh install reaches the title/menu without crash, black screen, missing assets or stuck loading.
- [ ] Create a new worker/profile and complete the tutorial/onboarding.
- [ ] Confirm all buttons, dialogs, tooltips and navigation are reachable by touch.
- [ ] Confirm landscape/portrait behavior is intentional and system back never traps the player.
- [ ] Confirm safe areas, cutouts, gesture navigation and keyboard do not cover critical controls.

## Core gameplay and equipment

- [ ] Receive a scrap delivery; inspect it, see the correct materials/condition and complete the negotiation flow.
- [ ] Weigh material on the scale; verify displayed weight, payout and transaction history agree.
- [ ] Sort all supported materials into the correct bins; verify the 15% sorting bonus is awarded only when its conditions are met.
- [ ] Use the wire stripper; verify copper and insulation outputs, machine state, input feedback and payout.
- [ ] Operate the HB-40 baler; verify loading, cycle, finished bale and material accounting.
- [ ] Process the 1998 Crestline LX vehicle through the intake workflow.
- [ ] Use the SC-120 shell crusher and separation bench; verify shell/material separation and resulting inventory.
- [ ] Drive the diesel forklift; test steering, forward/reverse, mast raise/lower, forks, load pickup, carrying and placement.
- [ ] Test collisions, load stability, machine interlocks, blocked inputs and recovery from invalid actions.
- [ ] Verify prices, negotiation outcomes, machine costs, rewards and progression match the UI.
- [ ] Complete a full first-shift loop without needing developer/debug controls.

## Save, restore and lifecycle

- [ ] Confirm autosave after each major job, sale, purchase and progression milestone.
- [ ] Force-stop during a safe idle state, relaunch and verify the yard, inventory, money, machine states and progression restore.
- [ ] Background/resume during gameplay and while a machine is active; verify no stuck input, duplicated payout or lost job.
- [ ] Test low storage and app process recreation using a disposable profile.
- [ ] Test export/import and two-copy recovery using disposable saves only; never overwrite the primary save during corruption testing.
- [ ] Verify app data is excluded from Android cloud backup and device-to-device transfer; confirm save export/import is the supported manual backup path.

## Yard Owner Pass and connectivity

- [ ] Confirm the Play product `yard_owner_pass` is active at USD 4.99 and the displayed localized price comes from Play.
- [ ] Buy using a license tester/test card; confirm entitlement unlocks only after Play confirms purchase.
- [ ] Test a slow/pending test card; pending must not unlock the pass until Play confirms completion.
- [ ] Cancel the purchase flow; no entitlement or charge should be recorded.
- [ ] Force-stop/relaunch and use Restore Purchases; owned pass must remain available.
- [ ] Refund the test purchase in Play Console; confirm entitlement is revoked after the next authoritative restore/resume.
- [ ] Test airplane mode: core gameplay and local saves remain usable; purchase/restore reports unavailable and never grants a pass from an unconfirmed state.
- [ ] Confirm no unexpected location, camera, microphone, contacts or broad-storage permission prompt appears.

## Performance, stability and comfort

- [ ] Play continuously for at least 15 minutes on each device, including delivery, sorting, wire stripping, baling, vehicle processing and forklift use.
- [ ] Record average and 1% low FPS/frame pacing, peak memory, thermal throttling, battery drain and any crash/ANR.
- [ ] Test low graphics/30 FPS on the lower-end device; verify it remains playable and all machine feedback stays readable.
- [ ] Verify audio, haptics, mute/volume controls, text size, contrast and accessibility options.
- [ ] Verify no stuck joystick/touch state after multi-touch, app switch, incoming notification or screen lock.
- [ ] Test app update over the previous signed build without losing the primary save.

## Store screenshots

Capture genuine screenshots from the final release build or Play test-track install. Do not use mockups or renders as gameplay screenshots.

- [ ] Yard overview with the main job board and equipment.
- [ ] Delivery inspection/negotiation interaction.
- [ ] Scale and sorted material bins with a real payout.
- [ ] Wire stripper showing copper/insulation output.
- [ ] HB-40 baler operating or completed bale.
- [ ] Vehicle intake and the Crestline LX.
- [ ] SC-120 shell crusher/separation bench.
- [ ] Forklift carrying a real load in the yard.

## Acceptance record

| Field | Result |
|---|---|
| Build versionName / versionCode | ☐ Record |
| Signer SHA-256 | ☐ Match production upload certificate |
| S24 / Android version | ☐ Record |
| Lower-end device / Android version | ☐ Record |
| First-shift gameplay | ☐ Pass / ☐ Fail |
| Machinery and vehicle jobs | ☐ Pass / ☐ Fail |
| Forklift and load physics | ☐ Pass / ☐ Fail |
| Save / restore / lifecycle | ☐ Pass / ☐ Fail |
| Yard Owner Pass purchase / pending / restore / refund | ☐ Pass / ☐ Fail |
| Performance / heat / stability | ☐ Pass / ☐ Fail |
| Genuine screenshots | ☐ 0 / 8 |
| Blockers / notes | ☐ Record |

**Release gate:** no crash, save-loss, payout duplication, broken machine/job, blocking control issue, false purchase unlock, unresolved privacy/policy issue or unacceptable performance on the declared supported-device floor.


## Procedural soundtrack and impact feedback

- [ ] Confirm the title theme plays on the title screen and a distinct yard/gameplay loop starts on entering the yard.
- [ ] Confirm music stays quieter than machine operation, impacts, tool use, deliveries, negotiation and UI SFX; verify mute/volume and background/resume behavior.
- [ ] Trigger machine, material, delivery and impact particle events; verify bursts remain bounded, invalid events do not evict valid queued effects, and effects do not obscure machine controls.
- [ ] Run a busy shift with repeated machine effects; check frame pacing, audio dropouts, memory and thermal behavior.


## Evidence record — December 27, 2026 (latest refresh)

PR #141 regression-test evidence: both CI workflows fail at the repeated-sale assertion after restore. The test verifies zero scale items in the restored payload, then observes cash rise from `$592.50` to `$672.50` after invoking `sellScaleLoad()` again. The other 649 web tests pass in those runs; Android compile/JVM tests pass. This is not accepted as a passing regression test until the extra `$80` is explained.

| Evidence | Status | Record |
|---|---|---|
| Main source CI | PASS | [52190507001](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52190507001), application source SHA `d2a22dcae23be22f7c2fa76e709d72eb00c17066`, 649 web tests |
| Documentation-only main CI | PASS | [52165686820](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52165686820), docs revision `761b64fafd59d668d7280a61520dee0f670990b1` |
| Release packaging rehearsal | PASS, disposable key only | [52190507062](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52190507062), versionCode 200, source SHA `d2a22dcae23be22f7c2fa76e709d72eb00c17066`; production signing/upload skipped |
| Production signing | OPEN — Walter gate | No production upload key/secrets configured |
| Physical Samsung acceptance | OPEN — Walter device gate | No results recorded |
| Lower-end physical device acceptance | OPEN — Walter device gate | No results recorded |
| Play-delivered install | OPEN — requires authorized track upload | No Play upload recorded |



## Evidence refresh — December 27, 2026

- Main CI [52165125530](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52165125530) passed on SHA `4b640bd16271cf7a3d7afc561f3f09545be8d0ae`: 50 web test files / 614 tests, production web build, listing/privacy checks, zero high/critical dependency advisories, Android Kotlin compilation and JVM test task.
- Android release rehearsal [52165125551](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/52165125551) passed on the same SHA at versionCode 263. Disposable-key AAB signature, R8 bridge/Billing preservation and 16 KB native alignment passed. Production signing and Play upload were skipped.
- No physical-device results have been recorded. All device rows below remain open until Walter performs the named checks.


## Autopilot visual audit — December 27, 2026

- **Do not submit the existing gameplay screenshots as final store assets.** The visual audit found stale HUD clock values `D1 · 166:xx` in screenshots 02, 05, 06 and 07. Current source has `SHIFT_DURATION_SECONDS = 240` and displays the remaining shift as minutes:seconds, so a fresh yard begins at 4:00. These screenshots are from an older state/build and do not match current source.
- Screenshot 01 shows `Owner Pass active`, while screenshot 04 shows the purchase prompt. Capture the primary title screenshot in the normal base-game state; if an active-pass screenshot is retained, label it as the paid entitlement state rather than implying every player starts with it.
- Screenshot 04 shows the US `$4.99` price. The live price is supplied by Google Play and may be localized. Capture the live US value for the US listing or use a price-neutral visual for regions sharing the same screenshot.
- Re-capture all seven gameplay screenshots from the same frozen, current candidate on a physical device. Do not edit the clock or composite UI into the screenshots. Review the genuine images for legibility, safe areas, touch overlays and actual current gameplay.
- Asset dimension and file-size checks passed; those checks do not prove the screenshot content is current or representative.
- The release artifact in run 52188259777 is versionCode 272, signed with a temporary throwaway key and **NOT FOR PLAY**. It is suitable only for disposable smoke testing; do not use it to update a production-signed install.



## Yard Hands — first closed-test scope (approved December 27, 2026)

Keep the existing Yard Hands implementation in the first closed-test candidate. Do not add employee-management features before feedback. On the recent and lower-end physical devices, verify only the existing supported flow:

- [ ] Open Yard Hands from the normal gameplay path; no blank, blocked or unreachable screen.
- [ ] Existing hire/employee selection and assignment controls respond correctly and cannot create duplicate assignments from a repeated tap.
- [ ] Existing work/task progression updates the expected state and does not grant duplicate rewards or payouts.
- [ ] Existing pay/expense behavior is understandable and does not produce negative, duplicated or silently missing transactions.
- [ ] Leaving the screen, backgrounding/resuming, and loading the saved yard preserves the expected employee and assignment state.
- [ ] Empty, unavailable or invalid states explain what the player can do next; no soft-lock.
- [ ] Touch targets remain usable in landscape, including on the lower-end device.

Record any failure as a targeted defect with reproduction steps. Do not use the closed test as a reason to add new employee systems; first establish whether players understand and value the current loop.
