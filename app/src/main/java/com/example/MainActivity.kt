package com.example

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Color as AndroidColor
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.view.ViewGroup
import android.webkit.ConsoleMessage
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.WebViewAssetLoader
import org.json.JSONObject

class MainActivity : ComponentActivity() {

  private var gameWebView: WebView? = null
  private var pendingExportJson: String? = null
  private val playGamesBridge by lazy { PlayGamesBridge(this) }

  private val createDocumentLauncher =
      registerForActivityResult(ActivityResultContracts.CreateDocument("application/json")) {
          uri: Uri? ->
        val json = pendingExportJson
        pendingExportJson = null
        if (uri != null && json != null) {
          try {
            contentResolver.openOutputStream(uri)?.use { stream ->
              stream.write(json.toByteArray(Charsets.UTF_8))
              stream.flush()
            }
            dispatchToWeb("window.__onAndroidSaveExported && window.__onAndroidSaveExported(true)")
          } catch (_: Exception) {
            dispatchToWeb("window.__onAndroidSaveExported && window.__onAndroidSaveExported(false)")
          }
        } else {
          dispatchToWeb("window.__onAndroidSaveExported && window.__onAndroidSaveExported(false)")
        }
      }

  private val openDocumentLauncher =
      registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri: Uri? ->
        if (uri != null) {
          try {
            val content =
                contentResolver.openInputStream(uri)?.bufferedReader(Charsets.UTF_8)?.use {
                  it.readText()
                }
            if (content != null) {
              dispatchToWeb(
                  "window.__onAndroidSaveImported && window.__onAndroidSaveImported(${JSONObject.quote(content)})"
              )
              return@registerForActivityResult
            }
          } catch (_: Exception) {
            // Fall through to failure callback
          }
        }
        dispatchToWeb("window.__onAndroidSaveImported && window.__onAndroidSaveImported(null)")
      }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    playGamesBridge.initialize()
    enableEdgeToEdge(
        statusBarStyle = SystemBarStyle.dark(AndroidColor.TRANSPARENT),
        navigationBarStyle = SystemBarStyle.dark(AndroidColor.TRANSPARENT),
    )

    setContent {
      BackHandler {
        dispatchToWeb("window.__onHostBackPressed && window.__onHostBackPressed()")
      }
      ScrapYardWebHost(
          onWebViewReady = { webView -> gameWebView = webView },
          bridge = AndroidPlatformBridge(),
      )
    }
  }

  override fun onPause() {
    super.onPause()
    dispatchToWeb("window.__onHostPause && window.__onHostPause()")
    gameWebView?.onPause()
  }

  override fun onResume() {
    super.onResume()
    gameWebView?.onResume()
    dispatchToWeb("window.__onHostResume && window.__onHostResume()")
  }

  override fun onDestroy() {
    gameWebView?.let { webView ->
      (webView.parent as? ViewGroup)?.removeView(webView)
      webView.destroy()
    }
    gameWebView = null
    super.onDestroy()
  }

  private fun dispatchToWeb(script: String) {
    gameWebView?.post { gameWebView?.evaluateJavascript(script, null) }
  }

  inner class AndroidPlatformBridge {
    @JavascriptInterface
    fun getPlatform(): String = "android"

    @JavascriptInterface
    fun vibrate(durationMs: Long) {
      val clamped = durationMs.coerceIn(5L, 200L)
      try {
        val vibrator: Vibrator? =
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
              val manager =
                  getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
              manager?.defaultVibrator
            } else {
              @Suppress("DEPRECATION")
              getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
            }
        if (vibrator?.hasVibrator() == true) {
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            vibrator.vibrate(
                VibrationEffect.createOneShot(clamped, VibrationEffect.DEFAULT_AMPLITUDE)
            )
          } else {
            @Suppress("DEPRECATION")
            vibrator.vibrate(clamped)
          }
        }
      } catch (_: Exception) {
        // Ignore haptic failures on devices without vibrator hardware
      }
    }

    @JavascriptInterface
    fun exportSaveJson(filename: String, json: String) {
      val safeName =
          filename.replace(Regex("[^a-zA-Z0-9._-]"), "_").ifBlank { "scrapyard_save.json" }
      runOnUiThread {
        pendingExportJson = json
        createDocumentLauncher.launch(safeName)
      }
    }

    @JavascriptInterface
    fun requestImportSaveJson() {
      runOnUiThread { openDocumentLauncher.launch(arrayOf("application/json", "text/plain")) }
    }

    @JavascriptInterface
    fun exitApp() {
      runOnUiThread { finish() }
    }

    // --- Google Play Games Services -------------------------------------
    // These five methods are what switch the web client from its local
    // preview mode to real Play Games records (see docs/GOOGLE_PLAY_GAMES.md).

    @JavascriptInterface
    fun playGamesSignIn() {
      playGamesBridge.signIn()
    }

    @JavascriptInterface
    fun playGamesUnlock(achievementId: String) {
      playGamesBridge.unlockAchievement(achievementId)
    }

    @JavascriptInterface
    fun playGamesSubmitScore(leaderboardId: String, score: Double) {
      playGamesBridge.submitScore(leaderboardId, score)
    }

    @JavascriptInterface
    fun playGamesSaveSnapshot(json: String) {
      playGamesBridge.saveSnapshot(json) { ok ->
        dispatchToWeb(
            "window.__onPlayGamesSnapshotSaved && window.__onPlayGamesSnapshotSaved($ok)"
        )
      }
    }

    @JavascriptInterface
    fun playGamesLoadSnapshot() {
      playGamesBridge.loadSnapshot { json ->
        val argument = if (json == null) "null" else JSONObject.quote(json)
        dispatchToWeb(
            "window.__onPlayGamesSnapshotLoaded && window.__onPlayGamesSnapshotLoaded($argument)"
        )
      }
    }

    @JavascriptInterface
    fun getPlayGamesPlayerName(): String = playGamesBridge.playerName()
  }
}

@SuppressLint("SetJavaScriptEnabled")
@Composable
private fun ScrapYardWebHost(
    onWebViewReady: (WebView) -> Unit,
    bridge: MainActivity.AndroidPlatformBridge,
) {
  Box(modifier = Modifier.fillMaxSize().background(Color(0xFF14181D))) {
    AndroidView(
        modifier = Modifier.fillMaxSize(),
        factory = { context ->
          val assetLoader =
              WebViewAssetLoader.Builder()
                  .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(context))
                  .build()

          WebView(context).apply {
            setBackgroundColor(AndroidColor.parseColor("#14181D"))
            isVerticalScrollBarEnabled = false
            isHorizontalScrollBarEnabled = false
            overScrollMode = WebView.OVER_SCROLL_NEVER

            settings.apply {
              javaScriptEnabled = true
              domStorageEnabled = true
              databaseEnabled = true
              allowFileAccess = false
              allowContentAccess = false
              mediaPlaybackRequiresUserGesture = false
              useWideViewPort = true
              loadWithOverviewMode = true
              setSupportZoom(false)
              builtInZoomControls = false
              displayZoomControls = false
              mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
              cacheMode = WebSettings.LOAD_DEFAULT
            }

            addJavascriptInterface(bridge, "AndroidBridge")

            val injectSafeArea: (WindowInsetsCompat) -> Unit = { insets ->
              val bars =
                  insets.getInsets(
                      WindowInsetsCompat.Type.systemBars() or
                          WindowInsetsCompat.Type.displayCutout()
                  )
              val density = context.resources.displayMetrics.density
              val top = (bars.top / density)
              val right = (bars.right / density)
              val bottom = (bars.bottom / density)
              val left = (bars.left / density)
              val js =
                  """
                  (function(){
                    var r = document.documentElement;
                    if (!r) return;
                    r.style.setProperty('--safe-top', '${top}px');
                    r.style.setProperty('--safe-right', '${right}px');
                    r.style.setProperty('--safe-bottom', '${bottom}px');
                    r.style.setProperty('--safe-left', '${left}px');
                  })();
                  """
                      .trimIndent()
              post { evaluateJavascript(js, null) }
            }

            ViewCompat.setOnApplyWindowInsetsListener(this) { _, insets ->
              injectSafeArea(insets)
              insets
            }

            webChromeClient =
                object : WebChromeClient() {
                  override fun onConsoleMessage(consoleMessage: ConsoleMessage?): Boolean = true
                }

            webViewClient =
                object : WebViewClient() {
                  override fun shouldInterceptRequest(
                      view: WebView?,
                      request: WebResourceRequest,
                  ): WebResourceResponse? {
                    return assetLoader.shouldInterceptRequest(request.url)
                  }

                  override fun onPageFinished(view: WebView?, url: String?) {
                    super.onPageFinished(view, url)
                    ViewCompat.getRootWindowInsets(this@apply)?.let(injectSafeArea)
                  }
                }

            loadUrl("https://appassets.androidplatform.net/assets/web/index.html")
            onWebViewReady(this)
          }
        },
    )
  }
}
