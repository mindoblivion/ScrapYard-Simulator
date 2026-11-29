package com.example

import android.app.Activity
import com.google.android.gms.games.PlayGames
import com.google.android.gms.games.PlayGamesSdk
import com.google.android.gms.games.snapshot.SnapshotMetadataChange

/**
 * Google Play Games Services v2 wiring for the WebView game.
 *
 * The web client calls this class through the `AndroidBridge` JavaScript
 * interface in MainActivity. Every call is best effort: if the player is signed
 * out, if the Play Console IDs below have not been filled in yet, or if Play
 * Games is unavailable on the device, the callbacks report failure and the web
 * client keeps using its local progress and IndexedDB saves.
 *
 * Play Console generates its own numeric IDs, so the achievement and
 * leaderboard slugs used by the web client are mapped here. Fill each value
 * with the ID shown in Play Console → Play Games Services → Achievements /
 * Leaderboards before shipping a release build.
 */
class PlayGamesBridge(private val activity: Activity) {

  companion object {
    const val SNAPSHOT_NAME = "scrapyard_save_v1"

    /** Slug → Play Console achievement ID. */
    val ACHIEVEMENT_IDS: Map<String, String> =
        mapOf(
            "first_sale" to "",
            "first_purchase" to "",
            "first_vehicle" to "",
            "first_crush" to "",
            "first_ingot" to "",
            "level_5" to "",
            "level_10" to "",
            "ton_up" to "",
            "five_figures" to "",
            "contract_5" to "",
            "max_upgrade" to "",
            "crusher_crew" to "",
            "first_goal" to "",
            "goal_5" to "",
            "crew_hired" to "",
            "crew_full" to "",
        )

    /** Slug → Play Console leaderboard ID. */
    val LEADERBOARD_IDS: Map<String, String> =
        mapOf(
            "yard_earnings" to "",
            "yard_kg" to "",
            "yard_crusher" to "",
            "yard_rank" to "",
            "yard_crew" to "",
        )
  }

  private var cachedPlayerName: String = ""

  /** Must run before any other Play Games call. */
  fun initialize() {
    runCatching { PlayGamesSdk.initialize(activity) }
  }

  fun playerName(): String = cachedPlayerName

  fun signIn() {
    runCatching {
      PlayGames.getGamesSignInClient(activity)
          .signIn()
          .addOnCompleteListener { task ->
            if (task.isSuccessful && task.result?.isAuthenticated == true) {
              refreshPlayerName()
            }
          }
    }
  }

  private fun refreshPlayerName() {
    runCatching {
      PlayGames.getPlayersClient(activity)
          .currentPlayer
          .addOnSuccessListener { player -> cachedPlayerName = player.displayName ?: "" }
    }
  }

  fun unlockAchievement(slug: String) {
    val id = ACHIEVEMENT_IDS[slug]?.takeIf { it.isNotBlank() } ?: return
    runCatching { PlayGames.getAchievementsClient(activity).unlock(id) }
  }

  fun submitScore(slug: String, score: Double) {
    val id = LEADERBOARD_IDS[slug]?.takeIf { it.isNotBlank() } ?: return
    runCatching {
      PlayGames.getLeaderboardsClient(activity).submitScore(id, score.toLong().coerceAtLeast(0L))
    }
  }

  fun saveSnapshot(json: String, onResult: (Boolean) -> Unit) {
    val client = runCatching { PlayGames.getSnapshotsClient(activity) }.getOrNull()
    if (client == null) {
      onResult(false)
      return
    }
    runCatching {
          client
              .open(SNAPSHOT_NAME, true)
              .addOnCompleteListener { task ->
                val snapshot = if (task.isSuccessful) task.result?.data else null
                if (snapshot == null) {
                  onResult(false)
                  return@addOnCompleteListener
                }
                val written =
                    runCatching {
                          snapshot.contents.writeBytes(json.toByteArray(Charsets.UTF_8))
                        }
                        .getOrDefault(false)
                if (!written) {
                  onResult(false)
                  return@addOnCompleteListener
                }
                val change =
                    SnapshotMetadataChange.Builder()
                        .setDescription("Scrap Yard Simulator save")
                        .build()
                client
                    .commitAndClose(snapshot, change)
                    .addOnCompleteListener { commit -> onResult(commit.isSuccessful) }
              }
        }
        .onFailure { onResult(false) }
  }

  fun loadSnapshot(onResult: (String?) -> Unit) {
    val client = runCatching { PlayGames.getSnapshotsClient(activity) }.getOrNull()
    if (client == null) {
      onResult(null)
      return
    }
    runCatching {
          client
              .open(SNAPSHOT_NAME, false)
              .addOnCompleteListener { task ->
                val snapshot = if (task.isSuccessful) task.result?.data else null
                val json =
                    runCatching {
                          snapshot?.contents?.readFully()?.toString(Charsets.UTF_8)
                        }
                        .getOrNull()
                onResult(json?.takeIf { it.isNotBlank() })
              }
        }
        .onFailure { onResult(null) }
  }
}
