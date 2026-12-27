package com.diptej7.sealednotes

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews

/** A home screen button that opens the app on a bad-day note. It never shows the note itself. */
class RoughDayWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        val open = Intent(context, MainActivity::class.java).setAction(MainActivity.ROUGH_DAY)
        val tap = PendingIntent.getActivity(context, 1, open, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val view = RemoteViews(context.packageName, R.layout.rough_widget).apply { setOnClickPendingIntent(R.id.rough, tap) }
        manager.updateAppWidget(ids, view)
    }
}
