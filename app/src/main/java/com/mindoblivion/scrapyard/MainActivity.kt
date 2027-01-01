package com.mindoblivion.scrapyard

import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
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
import androidx.annotation.Keep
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
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.IOException
import java.io.InputStream
import org.json.JSONObject

private const val MAX_SAVE_IMPORT_BYTES = 4_000_000

/** Only the bundled HTTPS origin may be loaded inside the privileged WebView. */
internal fun isTrustedGameAssetUrl(uri: Uri): Boolean =
    uri.scheme.equals("https", ignoreCase = true) &&
        uri.host.equals("appassets.androidplatform.net", ignoreCase = true) &&
        (uri.port == -1 || uri.port == 443)

/** The only outbound link the game makes: Settings > About > Send feedback (fixed address). */
internal fun isFeedbackMailto(uri: Uri): Boolean =
    uri.scheme.equals("mailto", ignoreCase = true) &&
        (uri.schemeSpecificPart ?: "").substringBefore('?').equals(FEEDBACK_EMAIL, ignoreCase = true)

internal const val FEEDBACK_EMAIL = "phatass731@gmail.com"

/** Read a user-selected save with a hard byte ceiling to avoid unbounded WebView-host memory use. */
internal fun readUtf8Limited(input: InputStream, maxBytes: Int = MAX_SAVE_IMPORT_BYTES): String {
  require(maxBytes > 0) { "maxBytes must be positive" }
  val output = ByteArrayOutputStream(minOf(maxBytes, 8192))
  val buffer = ByteArray(8192)
  var total = 0
  while (true) {
    val count = input.read(buffer)
    if (count < 0) break
    if (count == 0) continue
    if (count > maxBytes - total) {
      throw IOException("Save file exceeds the " + maxBytes + "-byte import limit")
    }
    output.write(buffer, 0, count)
    total += count
  }
  return output.toString(Charsets.UTF_8.name())
}

class MainActivity : ComponentActivity() {

  private var gameWebView: WebView? = null
  internal var pendingExportJson: String? = null
  internal var billing: PassBilling? = null

  /** True once the game page has finished loading; the splash screen stays up until then. */
  @Volatile private var pageReady = false
  private var splashStartMs = 0L

  /** Bumped to rebuild the WebView after its renderer process died (OOM kill / crash). */
  private var webViewGeneration by mutableIntStateOf(0)
  private var recoveries = 0

  internal val createDocumentLauncher =
      registerForActivityResult(ActivityResultContracts.CreateDocument("application/json")) {
          uri: Uri? ->
        val json = pendingExportJson
        pendingExportJson = null
        if (uri != null && json != null) {
          try {
            val output = contentResolver.openOutputStream(uri)
                ?: throw IllegalStateException("Could not open the selected save destination")
            output.use { stream ->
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

  internal val openDocumentLauncher =
      registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri: Uri? ->
        if (uri != null) {
          try {
            val content =
                contentResolver.openInputStream(uri)?.use { input ->
                  readUtf8Limited(input)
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

    // PASS_SOLD is false on the amazon flavor unless it was built with
    // AMAZON_IAP_ENABLED=true: no store connection is made and the game hides the pass.
    billing =
        if (!BuildConfig.PASS_SOLD) null
        else createPassBilling(this) { json ->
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
            bridge = AndroidPlatformBridge(this@MainActivity),
            hapticsBridge = AndroidHapticsBridge(this@MainActivity),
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
    // The store is the source of truth for the pass: re-check owned purchases on every resume
    // (catches refunds, pending payments that completed, purchases on another device).
    billing?.refresh("sync")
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

  internal fun dispatchToWeb(script: String) {
    gameWebView?.post { gameWebView?.evaluateJavascript(script, null) }
  }

}

@Keep
class AndroidPlatformBridge(private val host: MainActivity) {
  @JavascriptInterface
  @Keep
  fun getPlatform(): String = "android"

  /** Storefront this build ships to: "play" or "amazon" (BuildConfig.STORE). */
  @JavascriptInterface
  @Keep
  fun getStore(): String = BuildConfig.STORE

  /** True only when this build sells the Yard Owner Pass (BuildConfig.PASS_SOLD). */
  @JavascriptInterface
  @Keep
  fun isPassSold(): Boolean = BuildConfig.PASS_SOLD


  @JavascriptInterface
  @Keep
  fun exportSaveJson(filename: String, json: String) {
    val safeName =
        filename.replace(Regex("[^a-zA-Z0-9._-]"), "_").ifBlank { "scrapyard_save.json" }
    host.runOnUiThread {
      host.pendingExportJson = json
      try {
        host.createDocumentLauncher.launch(safeName)
      } catch (_: Exception) {
        host.pendingExportJson = null
        host.dispatchToWeb("window.__onAndroidSaveExported && window.__onAndroidSaveExported(false)")
      }
    }
  }

  @JavascriptInterface
  @Keep
  fun requestImportSaveJson() {
    host.runOnUiThread {
      try {
        host.openDocumentLauncher.launch(arrayOf("application/json", "text/plain"))
      } catch (_: Exception) {
        host.dispatchToWeb("window.__onAndroidSaveImported && window.__onAndroidSaveImported(null)")
      }
    }
  }

  /** Returns the last known pass state immediately; fresh state follows via __onBillingUpdate. */
  @JavascriptInterface
  @Keep
  fun billingState(): String {
    host.runOnUiThread { host.billing?.refresh("restore") }
    return host.billing?.currentStateJson() ?: PassState.json("state", false, false, false, null)
  }

  @JavascriptInterface
  @Keep
  fun billingPurchase() {
    host.runOnUiThread { host.billing?.launchPurchase(host) }
  }

  @JavascriptInterface
  @Keep
  fun billingRestore() {
    host.runOnUiThread { host.billing?.refresh("restore") }
  }

  @JavascriptInterface
  @Keep
  fun exitApp() {
    host.runOnUiThread { host.finish() }
  }

  /** "versionName|versionCode" for Settings > About. */
  @JavascriptInterface
  @Keep
  fun getAppVersion(): String = "${BuildConfig.VERSION_NAME}|${BuildConfig.VERSION_CODE}"

  /**
   * Settings > About > Privacy policy. Opens one fixed URL in the user's
   * browser; the page cannot pass a URL, so the bridge can't be used to
   * open anything else. The WebView itself still never navigates off the
   * bundled game (shouldOverrideUrlLoading below).
   */
  @JavascriptInterface
  @Keep
  fun openPrivacyPolicy() {
    host.runOnUiThread {
      try {
        host.startActivity(
            Intent(Intent.ACTION_VIEW, Uri.parse(PRIVACY_POLICY_URL))
                .addCategory(Intent.CATEGORY_BROWSABLE)
        )
      } catch (_: ActivityNotFoundException) {
        // No browser installed: the in-app copy of the policy is still readable.
      } catch (_: SecurityException) {
        // Same fallback.
      }
    }
  }
}

internal const val PRIVACY_POLICY_URL = "https://mindoblivion.github.io/scrapyard-privacy/"


/** Separate, stable WebView haptics endpoint so R8 cannot merge it with billing callbacks. */
@Keep
class AndroidHapticsBridge(private val host: MainActivity) {
  @JavascriptInterface
  @Keep
  fun vibrate(durationMs: Long) {
    val clamped = durationMs.coerceIn(5L, 200L)
    try {
      val vibrator: Vibrator? =
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val manager =
                host.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
            manager?.defaultVibrator
          } else {
            @Suppress("DEPRECATION")
            host.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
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

}


private const val TAG = "ScrapYard"
private const val GAME_URL = "https://appassets.androidplatform.net/assets/web/index.html"

@SuppressLint("SetJavaScriptEnabled")
@Composable
private fun ScrapYardWebHost(
    onWebViewReady: (WebView) -> Unit,
    bridge: AndroidPlatformBridge,
    hapticsBridge: AndroidHapticsBridge,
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
            addJavascriptInterface(hapticsBridge, "AndroidHaptics")

            // Edge-to-edge (targetSdk 36): the page draws under the status bar, the
            // display cutout / punch-hole and the gesture-nav strip. Many WebView
            // builds still report env(safe-area-inset-*) as 0, so the host bridges
            // the real insets into CSS as --android-safe-*; styles.css takes
            // max(env(), bridged) so newer WebViews that do report env() are not
            // counted twice. Values are CSS px (dp).
            var lastSafeArea = ""
            val injectSafeArea: (WindowInsetsCompat) -> Unit = { insets ->
              val bars =
                  insets.getInsets(
                      WindowInsetsCompat.Type.systemBars() or
                          WindowInsetsCompat.Type.displayCutout()
                  )
              // The nav bar is hidden (swipe to show), but gesture navigation keeps a
              // home-gesture strip at the bottom; keep HUD buttons out of it, capped
              // at 24dp so 3-button devices don't lose a whole bar's height.
              val gestures = insets.getInsets(WindowInsetsCompat.Type.mandatorySystemGestures())
              val density = context.resources.displayMetrics.density
              val capPx = (24f * density).toInt()
              val top = Math.round(bars.top / density)
              val right = Math.round(bars.right / density)
              val bottom = Math.round(maxOf(bars.bottom, minOf(gestures.bottom, capPx)) / density)
              val left = Math.round(bars.left / density)
              val key = "$top,$right,$bottom,$left"
              if (key != lastSafeArea) {
                lastSafeArea = key
                val js =
                    """
                    (function(){
                      var r = document.documentElement;
                      if (!r) return;
                      r.style.setProperty('--android-safe-top', '${top}px');
                      r.style.setProperty('--android-safe-right', '${right}px');
                      r.style.setProperty('--android-safe-bottom', '${bottom}px');
                      r.style.setProperty('--android-safe-left', '${left}px');
                      window.__androidSafeArea = { top: $top, right: $right, bottom: $bottom, left: $left };
                    })();
                    """
                        .trimIndent()
                post { evaluateJavascript(js, null) }
              }
            }

            ViewCompat.setOnApplyWindowInsetsListener(this) { _, insets ->
              injectSafeArea(insets)
              insets
            }
            // Compose's AndroidView doesn't always forward insets to the child view,
            // and a 180-degree flip (sensorLandscape, configChanges handled) moves the
            // punch-hole to the other side without a new config; re-read the root
            // insets whenever the WebView is laid out again.
            addOnLayoutChangeListener { v, _, _, _, _, _, _, _, _ ->
              ViewCompat.getRootWindowInsets(v)?.let(injectSafeArea)
            }

            webChromeClient =
                object : WebChromeClient() {
                  override fun onConsoleMessage(consoleMessage: ConsoleMessage?): Boolean = true
                }

            webViewClient =
                object : WebViewClient() {
                  // The JS bridge (billing, save export) must only ever be reachable
                  // from the bundled game. Block navigation anywhere else: the game
                  // is fully offline and has no external links by design.
                  override fun shouldOverrideUrlLoading(
                      view: WebView?,
                      request: WebResourceRequest?,
                  ): Boolean {
                    val url = request?.url ?: return true
                    if (isFeedbackMailto(url)) {
                      // Settings > About > Send feedback: hand the prefilled email to
                      // the user's mail app; the WebView itself stays on the game.
                      try {
                        view?.context?.startActivity(Intent(Intent.ACTION_SENDTO, url))
                      } catch (_: ActivityNotFoundException) {
                        // No mail app: the address is also shown as text in About.
                      } catch (_: SecurityException) {}
                      return true
                    }
                    return !isTrustedGameAssetUrl(url)
                  }

                  override fun shouldInterceptRequest(
                      view: WebView?,
                      request: WebResourceRequest,
                  ): WebResourceResponse? {
                    // shouldOverrideUrlLoading protects navigations, not subresource
                    // requests. Fail closed here too: no remote script, image, font or
                    // fetch request may escape the bundled offline game origin.
                    if (!isTrustedGameAssetUrl(request.url)) {
                      return WebResourceResponse(
                          "text/plain",
                          "UTF-8",
                          403,
                          "Forbidden",
                          emptyMap(),
                          ByteArrayInputStream(ByteArray(0)),
                      )
                    }
                    if (request.url.path == "/favicon.ico") {
                      return WebResourceResponse(
                          "image/x-icon",
                          null,
                          204,
                          "No Content",
                          emptyMap(),
                          ByteArrayInputStream(ByteArray(0)),
                      )
                    }
                    return assetLoader.shouldInterceptRequest(request.url)
                        ?: WebResourceResponse(
                            "text/plain",
                            "UTF-8",
                            404,
                            "Not Found",
                            emptyMap(),
                            ByteArrayInputStream(ByteArray(0)),
                        )
                  }

                  override fun onPageFinished(view: WebView?, url: String?) {
                    super.onPageFinished(view, url)
                    // A fresh page has no inline vars yet: force a re-send.
                    lastSafeArea = ""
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
