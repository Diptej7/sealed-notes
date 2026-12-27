package com.diptej7.sealednotes

import android.content.Context
import android.content.SharedPreferences
import androidx.core.content.edit
import java.time.LocalDateTime

/** Everything the app keeps, in one private file on this phone. */
class Store(private val context: Context) {
    val prefs: SharedPreferences = context.getSharedPreferences("sealed", Context.MODE_PRIVATE)

    fun get(key: String): String? = prefs.getString(key, null)
    fun set(key: String, value: String): Boolean = prefs.edit().putString(key, value).commit()
    fun remove(key: String) = prefs.edit(commit = true) { remove(key) }
    fun clear() = prefs.edit(commit = true) { clear() }

    fun hasBox() = NoteRules.parse(get("box")) != null
    fun screen(now: LocalDateTime = LocalDateTime.now()): Screen? = NoteRules.parse(get("box"))?.let { NoteRules.at(it, now) }
}
