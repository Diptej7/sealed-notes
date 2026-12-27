package com.diptej7.sealednotes

import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.addCallback
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.updatePadding
import androidx.webkit.WebViewAssetLoader

/** Shows the screens in web/, which are packed inside the app. Nothing is loaded from the internet. */
class MainActivity : ComponentActivity() {
    lateinit var web: WebView
        private set
    @Volatile private var pending = ""
    private var rough = false
    private var ready = false

    @SuppressLint("SetJavaScriptEnabled") // only our own packed pages ever load here
    override fun onCreate(state: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(state)
        val assets = WebViewAssetLoader.Builder().addPathHandler("/", WebViewAssetLoader.AssetsPathHandler(this)).build()
        web = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            addJavascriptInterface(Bridge(this@MainActivity), "SealedNotesAndroid")
            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest) = assets.shouldInterceptRequest(request.url)
                override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                    if (request.url.host == HOST) return false
                    openOutside(request.url)
                    return true
                }
                override fun onPageFinished(view: WebView, url: String) {
                    ready = true
                    showRough()
                }
            }
        }
        setContentView(web)
        ViewCompat.setOnApplyWindowInsetsListener(web) { view, insets ->
            val edge = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout() or WindowInsetsCompat.Type.ime())
            view.updatePadding(edge.left, edge.top, edge.right, edge.bottom)
            insets
        }
        onBackPressedDispatcher.addCallback(this) {
            web.evaluateJavascript("window.sealedNotes ? sealedNotes.back() : false") { handled ->
                when {
                    handled == "true" -> Unit
                    web.canGoBack() -> web.goBack()
                    else -> finish()
                }
            }
        }
        if (state == null) take(intent)
        web.loadUrl("https://$HOST/index.html")
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        take(intent)
    }

    override fun onResume() {
        super.onResume()
        if (!ready) return
        web.evaluateJavascript("window.sealedNotes && sealedNotes.resume()", null)
        showRough()
    }

    override fun onDestroy() {
        web.destroy()
        super.onDestroy()
    }

    private fun take(intent: Intent) {
        when (intent.action) {
            Intent.ACTION_SEND -> pending = intent.getStringExtra(Intent.EXTRA_TEXT).orEmpty()
            Intent.ACTION_VIEW -> pending = intent.dataString.orEmpty()
            ROUGH_DAY -> rough = true
        }
    }

    /** The message or link that opened the app, handed over once. */
    fun takeLink(): String = pending.also { pending = "" }

    private fun showRough() {
        if (!rough) return
        rough = false
        web.evaluateJavascript("window.sealedNotes && sealedNotes.rough()", null)
    }

    private fun openOutside(url: Uri) {
        val action = if (url.scheme == "mailto") Intent.ACTION_SENDTO else Intent.ACTION_VIEW
        try { startActivity(Intent(action, url)) } catch (_: ActivityNotFoundException) { /* nothing here can open it */ }
    }

    companion object {
        const val ROUGH_DAY = "com.diptej7.sealednotes.ROUGH_DAY"
        private const val HOST = WebViewAssetLoader.DEFAULT_DOMAIN
    }
}
