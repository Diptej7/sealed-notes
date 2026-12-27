package com.diptej7.sealednotes

import android.app.WallpaperColors
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.SharedPreferences
import android.graphics.Color
import android.os.Build
import android.service.wallpaper.WallpaperService
import android.view.SurfaceHolder
import androidx.annotation.RequiresApi
import androidx.core.content.ContextCompat

/** Draws one still frame each time it is seen or something changes, and nothing in between. */
class NotesWallpaper : WallpaperService() {
    override fun onCreateEngine(): Engine = NotesEngine()

    inner class NotesEngine : Engine(), SharedPreferences.OnSharedPreferenceChangeListener {
        private val store = Store(this@NotesWallpaper)
        private var shown: Screen? = null
        private var listening = false

        // While the screen is on, a new day or five o'clock on exam morning should show by itself.
        private val clock = object : BroadcastReceiver() {
            override fun onReceive(context: Context, intent: Intent) { if (store.screen() != shown) draw() }
        }

        override fun onCreate(holder: SurfaceHolder) {
            super.onCreate(holder)
            store.prefs.registerOnSharedPreferenceChangeListener(this)
        }

        override fun onDestroy() {
            store.prefs.unregisterOnSharedPreferenceChangeListener(this)
            listen(false)
            super.onDestroy()
        }

        override fun onVisibilityChanged(visible: Boolean) {
            listen(visible)
            if (visible) draw()
        }

        override fun onSurfaceChanged(holder: SurfaceHolder, format: Int, width: Int, height: Int) = draw()
        override fun onSurfaceRedrawNeeded(holder: SurfaceHolder) = draw()

        // The key is null when everything is deleted, on Android 11 and later.
        override fun onSharedPreferenceChanged(prefs: SharedPreferences, key: String?) { if (key == null || key == "box") draw() }

        @RequiresApi(Build.VERSION_CODES.O_MR1)
        override fun onComputeColors() = WallpaperColors(Color.valueOf(getColor(R.color.night)), null, null)

        private fun listen(on: Boolean) {
            if (on == listening) return
            listening = on
            if (!on) return unregisterReceiver(clock)
            val times = IntentFilter().apply {
                addAction(Intent.ACTION_TIME_TICK)
                addAction(Intent.ACTION_TIME_CHANGED)
                addAction(Intent.ACTION_TIMEZONE_CHANGED)
            }
            ContextCompat.registerReceiver(this@NotesWallpaper, clock, times, ContextCompat.RECEIVER_NOT_EXPORTED)
        }

        private fun draw() {
            val holder = surfaceHolder
            if (!holder.surface.isValid) return
            val canvas = holder.lockCanvas() ?: return
            try {
                shown = store.screen()
                Painter(resources).draw(canvas, shown)
            } finally {
                holder.unlockCanvasAndPost(canvas)
            }
        }
    }
}
