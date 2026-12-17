# Scrap Yard Simulator — physical Android acceptance

Candidate: versionName `2.0` / versionCode `199` from main Android release rehearsal [49805065423](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49805065423), source commit `e2d38beba0621d4024d867313bde4b3b962a2e47`. This is the latest disposable-key QA build; the workflow's production-signed AAB steps were skipped because production signing secrets are absent. Record the exact artifact metadata and signer before testing.  
Package: `com.mindoblivion.scrapyard`  
Purpose: human acceptance before internal/closed-track submission. CI does not replace this test.

Latest disposable release rehearsal passed: [GitHub Actions run 49805065423](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49805065423), versionName `2.0` / versionCode `199`. [Download the rehearsal APK artifact](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49805065423/artifacts/17004157745) (`scrapyard-release-rehearsal-NOT-FOR-PLAY-199`). The matching debug APK is artifact [17003912869](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49805065423/artifacts/17003912869); R8 mapping is [17003518978](https://github.com/mindoblivion/ScrapYard-Simulator/actions/runs/49805065423/artifacts/17003518978). These are disposable CI artifacts, signed with a temporary key, and must never be uploaded to Play or used to update a production-key install. The production AAB step was skipped because the four owner signing secrets are not configured.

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
