# Scrap Yard Simulator — Closed Test Field Kit

**Purpose:** Give the closed-test group clear instructions and produce actionable, privacy-conscious feedback.
**Track:** Google Play closed testing (Walter creates/publishes the track).
**Build:** Record the exact Play-delivered versionName, versionCode and release SHA before sending the opt-in link.
**Important:** This plan does not start the test. Walter controls the Play Console release and the 14-day clock.

## 1. Tester instructions (send only after Walter launches the track)

Thank you for helping test Scrap Yard Simulator.

1. Join the closed test using the Google account invited to the tester list.
2. Open the opt-in link and confirm that Google Play says you are a tester.
3. Install or update the app from Google Play. Do not sideload a different APK for this test.
4. Keep yourself opted in for the entire test period. If you leave the test and opt back in, your continuous opt-in period restarts.
5. Play the assigned scenarios where possible and report anything broken, confusing, slow or unexpectedly difficult.
6. Include your phone model, Android version, app version and steps to reproduce. A screenshot or short screen recording is useful when it does not expose personal information.
7. Do not send passwords, payment details, Google account details, private files or other sensitive information.
8. Do not uninstall or clear app storage while holding a save that you want to keep. Export a save first if you are asked to test save recovery.
9. For purchase testing, only use a Google Play license-tester/test-card flow explicitly arranged by the developer. Do not spend your own money.
10. Keep the app installed and remain opted in throughout the requested period.

The formal requirement is continuous opt-in; the daily scenarios below are a suggested test schedule, not a requirement to play every single day.

## 2. Tester roster and continuity log

Use tester IDs (T01–T14), not real names, in this repository. Keep the mapping to email addresses only in Walter's private records or Play Console.

| Tester ID | Role / device class | Invited | Opted in timestamp (UTC) | Last confirmed opted-in | Still opted in? | Notes |
|---|---|---|---|---|---|---|
| T01 | Primary modern Android | | | | | |
| T02 | Modern Android | | | | | |
| T03 | Modern Android | | | | | |
| T04 | Mid-range Android | | | | | |
| T05 | Mid-range Android | | | | | |
| T06 | Mid-range Android | | | | | |
| T07 | Lower-end Android | | | | | |
| T08 | Lower-end Android | | | | | |
| T09 | Large-screen Android | | | | | |
| T10 | Compact-screen Android | | | | | |
| T11 | Spanish-language test | | | | | |
| T12 | Accessibility / low-graphics test | | | | | |
| T13 | Reserve | | | | | |
| T14 | Reserve | | | | | |

**Clock rule:** Record the actual Play Console evidence of opt-in, not the invite date. Maintain at least 12 continuously opted-in testers. If someone opts out, their own continuous period restarts; if the group falls below 12, add a reserve promptly and check the Console's current requirement before treating the period as satisfied. Confirm the 12-person continuous period again when applying for production access.

## 3. Suggested 14-day test rotation

| Day | Scenario | What to report |
|---|---|---|
| 1 | Install, first launch, create worker/yard, tutorial and first shift | Install failures, blank screens, tutorial confusion, missing controls |
| 2 | Gate delivery, magnet inspection, negotiation and purchase | Wrong material identification, price errors, unclear seller choices |
| 3 | Sorting bins, weighing and sale | Wrong bin acceptance, weight/payout mismatch, duplicate or missing rewards |
| 4 | Wire stripper | Cable input, blade gap, feed speed, jams, copper/insulation outputs |
| 5 | Hydraulic baler | Loading, guards, cycle, bale output, stuck machine or lost material |
| 6 | Vehicle intake and dismantling | Purchase, fluid removal, components, disposal costs, repeated extraction |
| 7 | Car crusher and separation bench | Guard/interlock behavior, shell processing, material mass balance |
| 8 | Forklift | Steering, reverse, mast/forks, load pickup, carrying, placement, collision recovery |
| 9 | Foundry | Feedstock, temperature, flux/power cost, trip/cooldown, ingot output |
| 10 | Jobs, contracts, achievements and daily challenge | Objective clarity, progress tracking, exactly-once settlement |
| 11 | Economy and progression | Upgrade costs, wages, market prices, rewards, pacing, impossible grind walls |
| 12 | Save/reload, background/resume, offline play | Lost/duplicated progress, save corruption, clock changes, recovery behavior |
| 13 | Accessibility, Spanish, low graphics, audio/haptics and optional billing test | Text fit, contrast, touch targets, translations, performance, pending/restore states |
| 14 | Repeat the full first-shift loop and the two most important personal scenarios | Remaining defects, overall usability, final retest and confidence |

## 4. Standard bug report template

Copy one report per issue. Do not include personal or payment information.

- **Report ID:**
- **Tester ID (T01–T14):**
- **App versionName / versionCode:**
- **Phone model:**
- **Android version:**
- **Graphics setting / language:**
- **Scenario / screen:**
- **Severity:** Blocker / Critical / Major / Minor / Suggestion
- **Summary:**
- **Steps to reproduce:**
  1.
  2.
  3.
- **Expected result:**
- **Actual result:**
- **Frequency:** Every time / Often / Once
- **Does it block further play?** Yes / No
- **Save or progress at risk?** Yes / No / Unknown
- **Screenshot or short recording attached?** Yes / No
- **Can you reproduce after restarting?** Yes / No / Not tested

## 5. Severity and response rules

- **Blocker:** app cannot install or launch; tester cannot enter the yard; progression is universally blocked.
- **Critical:** crash/ANR, save loss/corruption, duplicate or missing money/items, purchase entitlement granted incorrectly, privacy/security issue, or data damage.
- **Major:** a core machine/job/control is unusable or a common flow is blocked for a meaningful device group.
- **Minor:** isolated visual, audio, text, localization or interaction defect with a workaround.
- **Suggestion:** balance, polish, clarity or feature request that does not block the current test.

During the 14-day window, fix blockers and critical defects first. Do not add unrelated features. Every fix needs a reproducer, regression test where possible, a new build identity, and retest evidence. Keep the old artifact and source SHA for rollback.

## 6. Daily operations checklist (Walter / release lead)

- [ ] Confirm at least 12 testers remain opted in; record the Console evidence and timestamp.
- [ ] Review new feedback and deduplicate reports.
- [ ] Check crashes, ANRs, Android vitals and Play pre-launch findings when available.
- [ ] Triage every report and link actionable defects to a GitHub issue.
- [ ] Identify whether any issue risks saves, progression, purchase state or privacy.
- [ ] Decide whether to hold, patch or replace the test build; record why.
- [ ] If a new build is published, record its versionCode, versionName, commit SHA, artifact and change summary.
- [ ] Ask affected testers to retest the exact defect.
- [ ] Do not close the testing period until the continuous 14-day condition and current tester count are confirmed.

## 7. Exit criteria

- [ ] Required continuous opt-in period is met with at least 12 testers.
- [ ] No open Blocker or Critical issues.
- [ ] Every Major issue is fixed, has a documented safe workaround, or is explicitly accepted by Walter for a later update.
- [ ] First-shift loop and all core machinery have been exercised by testers.
- [ ] Save/load, background/resume and offline play have no unresolved data-loss defect.
- [ ] Billing tests (if performed) show correct pending, cancel, acknowledge, restore and refund behavior.
- [ ] Feedback is deduplicated and summarized with evidence and fix references.
- [ ] Play pre-launch report findings are reviewed.
- [ ] Production-access answers are prepared from actual test evidence; no invented participation or outcome claims.
- [ ] Walter explicitly approves moving to the production-access application stage.

## 8. Official references

- [Google Play testing requirements for new personal developer accounts](https://support.google.com/googleplay/android-developer/answer/14151465)
- [Google Play Data Safety section](https://support.google.com/googleplay/android-developer/answer/10787469)
- [Google Play target API policy](https://support.google.com/googleplay/android-developer/answer/16561298)
