package com.diptej7.sealednotes

import android.app.WallpaperManager
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.ClipboardManager
import android.content.ComponentName
import android.content.Intent
import android.webkit.JavascriptInterface

/** What the screens can ask Android to do. web/app.js uses it as window.SealedNotesAndroid. */
class Bridge(private val activity: MainActivity) {
    private val store = Store(activity)

    @JavascriptInterface fun get(key: String): String = store.get(key) ?: "null"

    @JavascriptInterface fun set(key: String, value: String): Boolean {
        val saved = store.set(key, value)
        if (key == "box" && StillPicture.isOn(activity)) StillPicture.update(activity)
        return saved
    }

    @JavascriptInterface fun remove(key: String) = store.remove(key)

    @JavascriptInterface fun clear() {
        if (StillPicture.isOn(activity)) {
            StillPicture.turnOff(activity)
            StillPicture.removePicture(activity)
        }
        store.clear()
    }

    @JavascriptInterface fun takeLink(): String = activity.takeLink()

    @JavascriptInterface fun copy(text: String) =
        activity.getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText("Sealed Notes", text))

    @JavascriptInterface fun share(text: String) {
        val send = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text)
        activity.startActivity(Intent.createChooser(send, null))
    }

    @JavascriptInterface fun wallpaper(): String = when {
        StillPicture.isOn(activity) -> "still"
        WallpaperManager.getInstance(activity).wallpaperInfo?.packageName == activity.packageName -> "live"
        else -> "off"
    }

    @JavascriptInterface fun setLive() {
        StillPicture.turnOff(activity)
        val ours = Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER)
            .putExtra(WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT, ComponentName(activity, NotesWallpaper::class.java))
        for (intent in listOf(ours, Intent(WallpaperManager.ACTION_LIVE_WALLPAPER_CHOOSER))) {
            try { return activity.startActivity(intent) } catch (_: ActivityNotFoundException) { /* try the next */ }
        }
    }

    @JavascriptInterface fun setStill(): Boolean = StillPicture.turnOn(activity)
}
