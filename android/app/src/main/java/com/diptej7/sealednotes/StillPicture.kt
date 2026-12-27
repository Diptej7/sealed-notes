package com.diptej7.sealednotes

import android.app.AlarmManager
import android.app.PendingIntent
import android.app.WallpaperManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Point
import android.hardware.display.DisplayManager
import android.view.Display
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId

/** For phones that won't put a live wallpaper on the lock screen: a picture, replaced when the day changes. */
class StillPicture : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (!isOn(context)) return
        val done = goAsync()
        Thread { try { update(context) } finally { done.finish() } }.start()
    }

    companion object {
        private const val KEY = "still"

        fun isOn(context: Context) = Store(context).get(KEY) == "true"

        fun turnOn(context: Context): Boolean {
            if (update(context)) return Store(context).set(KEY, "true")
            alarms(context).cancel(alarm(context))
            return false
        }

        fun turnOff(context: Context) {
            Store(context).remove(KEY)
            alarms(context).cancel(alarm(context))
        }

        /** Puts the phone's own lock screen back, so no words stay behind after "Delete everything". */
        fun removePicture(context: Context) {
            runCatching { WallpaperManager.getInstance(context).clear(WallpaperManager.FLAG_LOCK) }
        }

        fun update(context: Context): Boolean = runCatching {
            planNext(context) // first, so one failure doesn't stop tomorrow's picture
            val manager = WallpaperManager.getInstance(context)
            if (!manager.isWallpaperSupported || !manager.isSetWallpaperAllowed) return false
            val size = Point()
            @Suppress("DEPRECATION")
            context.getSystemService(DisplayManager::class.java).getDisplay(Display.DEFAULT_DISPLAY).getRealSize(size)
            val picture = Bitmap.createBitmap(minOf(size.x, size.y), maxOf(size.x, size.y), Bitmap.Config.ARGB_8888)
            Painter(context.resources).draw(Canvas(picture), Store(context).screen())
            manager.setBitmap(picture, null, false, WallpaperManager.FLAG_LOCK)
            true
        }.getOrDefault(false)

        private fun planNext(context: Context) {
            val now = LocalDateTime.now()
            val five = LocalDate.now().atTime(NoteRules.MORNING_OPENS, 0)
            val next = if (now < five) five else LocalDate.now().plusDays(1).atTime(0, 1)
            val at = next.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli()
            alarms(context).setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, alarm(context))
        }

        private fun alarms(context: Context) = context.getSystemService(AlarmManager::class.java)
        private fun alarm(context: Context) = PendingIntent.getBroadcast(
            context, 0, Intent(context, StillPicture::class.java), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
    }
}
