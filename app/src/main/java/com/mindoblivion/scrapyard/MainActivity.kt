package com.mindoblivion.scrapyard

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
import android.util.Log
import android.webkit.ConsoleMessage
import android.webkit.RenderProcessGoneDetail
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
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.webkit.WebViewAssetLoader
import org.json.JSONObject

class MainActivity : ComponentActivity() {

  private var gameWebView: WebView? = null
  private var pendingExportJson: String? = null
  private var billing: BillingManager? = null

  /** True once the game page has finished loading; the splash screen stays up until then. */
  @Volatile private var pageReady = false
  private var splashStartMs = 0L

  /** Bumped to rebuild the WebView after its renderer process died (OOM kill / crash). */
  private var webViewGeneration by mutableIntStateOf(0)
  private var recoveries = 0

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
    // Android 12+ splash (back-ported): held until the page loads, at most ~5 s.
    val splash = installSplashScreen()
    splashStartMs = System.currentTimeMillis()
    splash.setKeepOnScreenCondition {
      !pageReady && System.currentTimeMillis() - splashStartMs < 5000L
    }
    super.onCreate(savedInstanceState)
    enableEdgeToEdge(
        statusBarStyle = SystemBarStyle.dark(AndroidColor.TRANSPARENT),
        navigationBarStyle = SystemBarStyle.dark(AndroidColor.TRANSPARENT),
    )
    WindowCompat.getInsetsController(window, window.decorView).apply {
      systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
      hide(WindowInsetsCompat.Type.navigationBars())
    }

    billing =
        BillingManager(this) { json ->
          dispatchToWeb(
              "window.__onBillingUpdate && window.__onBillingUpdate(${JSONObject.quote(json)})"
          )
        }
    billing?.start()

    setContent {
      BackHandler {
        dispatchToWeb("window.__onHostBackPressed && window.__onHostBackPressed()")
      }
      val generation = webViewGeneration
      key(generation) {
        ScrapYardWebHost(
            onWebViewReady = { webView -> gameWebView = webView },
            bridge = AndroidPlatformBridge(),
            startUrl = if (generation == 0) GAME_URL else "$GAME_URL?recovered=1",
            onPageReady = { pageReady = true },
            onRendererGone = { dead -> recoverFromRendererCrash(dead) },
        )
      }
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
    // Play is the source of truth for the pass: re-check owned purchases on every resume
    // (catches refunds, pending payments that completed, purchases on another device).
    billing?.refresh("restore")
  }

  override fun onDestroy() {
    billing?.end()
    billing = null
    gameWebView?.let { webView ->
      (webView.parent as? ViewGroup)?.removeView(webView)
      webView.destroy()
    }
    gameWebView = null
    super.onDestroy()
  }

  /**
   * The WebView's renderer process was killed (low memory) or crashed. The old
   * WebView is unusable: drop it and build a fresh one that reopens the game,
   * which continues from the last autosave. Gives up after 3 recoveries in one
   * session so a renderer that keeps crashing cannot loop forever.
   */
  private fun recoverFromRendererCrash(dead: WebView) {
    (dead.parent as? ViewGroup)?.removeView(dead)
    dead.destroy()
    if (gameWebView === dead) gameWebView = null
    recoveries += 1
    if (recoveries > 3) {
      Log.w(TAG, "WebView renderer died $recoveries times; closing")
      finish()
      return
    }
    webViewGeneration += 1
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

    /** Returns the last known pass state immediately; fresh state follows via __onBillingUpdate. */
    @JavascriptInterface
    fun billingState(): String {
      runOnUiThread { billing?.refresh("restore") }
      return billing?.currentStateJson() ?: BillingManager.stateJson("state", false, false, false, null)
    }

    @JavascriptInterface
    fun billingPurchase() {
      runOnUiThread { billing?.launchPurchase(this@MainActivity) }
    }

    @JavascriptInterface
    fun billingRestore() {
      runOnUiThread { billing?.refresh("restore") }
    }

    @JavascriptInterface
    fun exitApp() {
      runOnUiThread { finish() }
    }
  }
}

private const val TAG = "ScrapYard"
private const val GAME_URL = "https://appassets.androidplatform.net/assets/web/index.html"

@SuppressLint("SetJavaScriptEnabled")
@Composable
private fun ScrapYardWebHost(
    onWebViewReady: (WebView) -> Unit,
    bridge: MainActivity.AndroidPlatformBridge,
    startUrl: String,
    onPageReady: () -> Unit,
    onRendererGone: (WebView) -> Unit,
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
                    onPageReady()
                  }

                  // Returning true keeps the app alive; the activity swaps in a new WebView.
                  override fun onRenderProcessGone(
                      view: WebView?,
                      detail: RenderProcessGoneDetail?,
                  ): Boolean {
                    val crashed = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) detail?.didCrash() else null
                    Log.w(TAG, "WebView renderer gone (crashed=$crashed); recreating")
                    val dead = view ?: this@apply
                    dead.post { onRendererGone(dead) }
                    return true
                  }
                }

            loadUrl(startUrl)
            onWebViewReady(this)
          }
        },
    )
  }
}
