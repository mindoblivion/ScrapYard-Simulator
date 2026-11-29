# Google Play Games Services integration

The web client ships a complete Play Games layer with a **local preview mode** so
achievements, leaderboards and cloud saves are playable in the browser. The
Android shell connects that layer to the real Play Games SDK through the
`AndroidBridge` JavaScript interface declared in
`web/src/sim/platformBridge.ts`.

This guide covers the Play Console and native bridge work that cannot be done
inside the web preview.

## What is already implemented in the web client

- 16 achievements with stable IDs and point values (`web/src/sim/playGames.ts`).
- 5 leaderboards with stable IDs and score formatting.
- Saved Games cloud-save sync/restore hooks with a two-step restore confirmation.
- Automatic achievement unlocks and leaderboard submissions from lifetime stats.
- In-app **Data safety**, **permissions**, **content rating** and **data deletion**
  summaries under Play Games → Policy.
- Play-compliant baseline: no ads, no in-app purchases, no third-party analytics,
  no account required, target SDK 36, VIBRATE + INTERNET permissions only.

## Achievement IDs

| ID | Name | Points |
| --- | --- | --- |
| `first_sale` | First Weigh-In | 5 |
| `first_purchase` | Wheeler Dealer | 5 |
| `first_vehicle` | Salvage Title | 10 |
| `first_crush` | Flat Rate | 10 |
| `first_ingot` | Molten Metal | 10 |
| `level_5` | Yard Boss | 25 |
| `level_10` | Scrap Magnate | 50 |
| `ton_up` | Ton of Trouble | 20 |
| `five_figures` | Five Figures | 30 |
| `contract_5` | Contractor | 20 |
| `max_upgrade` | Fully Equipped | 25 |
| `crusher_crew` | Crusher Crew | 40 |
| `first_goal` | Goal Getter | 5 |
| `goal_5` | Career Climber | 30 |
| `crew_hired` | Help Wanted | 10 |
| `crew_full` | Full Crew | 25 |

## Leaderboard IDs

| ID | Name | Score |
| --- | --- | --- |
| `yard_earnings` | Yard Net Worth | Lifetime sale earnings |
| `yard_kg` | Scrap Hauler | Lifetime kg sold |
| `yard_crusher` | Crusher Crew | Shells crushed |
| `yard_rank` | Yard Rank | Career level |
| `yard_crew` | Yard Crew | Crew hands hired |

Use these exact strings as the achievement and leaderboard IDs in Play Console so
the native bridge can forward the web client's calls without a mapping table.

## Android bridge contract

`web/src/sim/platformBridge.ts` calls these methods when the Android shell
provides them. Implement them on the `AndroidBridge` object in
`app/src/main/java/com/example/MainActivity.kt`.

| JS method | Behaviour |
| --- | --- |
| `getPlatform()` | Return `"android"`. |
| `playGamesSignIn()` | Start Play Games sign-in; expose the player name through `getPlayGamesPlayerName()`. |
| `playGamesUnlock(achievementId)` | Unlock the achievement. Safe to call repeatedly. |
| `playGamesSubmitScore(leaderboardId, score)` | Submit an integer score; keep the best score. |
| `playGamesSaveSnapshot(json)` | Write the JSON to the Saved Games snapshot `scrapyard_save_v1`, then call `window.__onPlayGamesSnapshotSaved(true/false)`. |
| `playGamesLoadSnapshot()` | Read the snapshot, then call `window.__onPlayGamesSnapshotLoaded(jsonOrNull)`. |
| `getPlayGamesPlayerName()` | Return the signed-in Play Games display name, or `null`. |

The bridge is optional. When `playGamesSignIn` is absent the web client stays in
local preview mode, so a build without Play Games still works.

## Play Console setup

1. Create the game in **Play Console → Play Games Services → Setup and management**.
2. Add the app package `com.aistudio.scrapyard.vkmqrx` and enable **Saved Games**.
3. Create the 16 achievements and 5 leaderboards with the IDs above.
4. Copy the **Application ID** (a numeric project ID).
5. Add it to the Android manifest:
   ```xml
   <meta-data
       android:name="com.google.android.gms.games.APP_ID"
       android:value="@string/game_services_project_id" />
   ```
   and define the string in `app/src/main/res/values/strings.xml`.
6. Add the Play Games SDK dependency in `gradle/libs.versions.toml` and
   `app/build.gradle.kts`:
   ```toml
   playServicesGames = "20.1.2"
   play-services-games-v2 = { group = "com.google.android.gms", name = "play-services-games-v2", version.ref = "playServicesGames" }
   ```
   ```kotlin
   implementation(libs.play.services.games.v2)
   ```
7. Use the Play Games v2 clients in `MainActivity`:
   - `PlayGames.getGamesSignInClient(this)`
   - `PlayGames.getAchievementsClient(this)`
   - `PlayGames.getLeaderboardsClient(this)`
   - `PlayGames.getSnapshotsClient(this)`
8. Add testers under **Play Games Services → Testers**, then test with a signed-in
   test account before publishing.
9. Complete the Play Console **Data safety** form using the answers shown in the
   in-app Policy tab and `docs/PRIVACY_POLICY.md`.
10. Host `docs/PRIVACY_POLICY.md` at a public URL and add that URL to the store
    listing.

## Saved Games notes

- Snapshot name: `scrapyard_save_v1`.
- Payload: the same JSON produced by **Export JSON** (schema v9, checksummed).
- Resolve conflicts with the Saved Games conflict API; prefer the snapshot with
  the newer `savedAtIso` when both exist.
- The web client only restores after the player confirms **Overwrite** in the
  Play Games sheet.

## Verification status

The web preview verifies local-mode achievements, leaderboards, cloud sync and
restore confirmation. Native Play Games sign-in and Saved Games require a Play
Console project and an Android build, so they are not automatically verified in
the Base44 sandbox.
