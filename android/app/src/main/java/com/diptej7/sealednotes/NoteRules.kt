package com.diptej7.sealednotes

import org.json.JSONObject
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.temporal.ChronoUnit.DAYS

data class Note(val key: String, val from: String, val kind: String, val text: String, val day: LocalDate?, val hidden: Boolean)
data class Box(val date: LocalDate, val notes: List<Note>, val morningKey: String?)
data class Screen(
    val left: Int,
    val note: Note? = null,
    val more: Int = 0,
    val waiting: List<String> = emptyList(),
    val again: Boolean = false,
    val choose: Boolean = false,
)

/** What the lock screen shows. The same rules as lockScreen in web/box.js, checked by the same shared cases. */
object NoteRules {
    private const val RETURN_EVERY = 3
    const val MORNING_OPENS = 5 // o'clock, in the phone's own time

    fun parse(saved: String?): Box? = runCatching {
        val o = JSONObject(saved!!)
        val list = o.getJSONArray("notes")
        val notes = (0 until list.length()).mapNotNull { i ->
            val n = list.optJSONObject(i) ?: return@mapNotNull null
            Note(n.getString("key"), n.getString("from"), n.getString("kind"), n.getString("text"),
                if (n.isNull("day")) null else LocalDate.parse(n.getString("day")), n.optBoolean("hidden"))
        }
        Box(LocalDate.parse(o.getString("date")), notes, if (o.isNull("morningKey")) null else o.getString("morningKey"))
    }.getOrNull()

    /** Before 5:00 on exam day the screen stays quiet, so a note isn't spent at one minute past midnight. */
    fun at(box: Box, now: LocalDateTime): Screen {
        val screen = lockScreen(box, now.toLocalDate())
        return if (screen.left == 0 && now.hour < MORNING_OPENS) Screen(0) else screen
    }

    fun lockScreen(box: Box, today: LocalDate): Screen {
        val left = DAYS.between(today, box.date).toInt()
        if (left < 0) return Screen(left)
        val shown = box.notes.filter { !it.hidden }
        val morning = shown.filter { it.kind == "morning" }
        val chosen = morning.find { it.key == box.morningKey }
        if (left == 0) {
            return if (chosen != null) Screen(0, chosen, morning.size - 1) else Screen(0, waiting = morning.map { it.from }.distinct())
        }
        val choose = left == 1 && morning.isNotEmpty() && chosen == null
        val ordinary = shown.filter { it.kind == "ordinary" && it.day != null }
        val todays = ordinary.filter { it.day == today }
        if (todays.isNotEmpty()) return Screen(left, todays[0], todays.size - 1, choose = choose)
        val opened = ordinary.filter { it.day!! < today }.sortedBy { it.day }
        if (opened.isEmpty()) return Screen(left, choose = choose)
        val quiet = DAYS.between(opened.last().day, today).toInt()
        if (quiet % RETURN_EVERY != 0) return Screen(left, choose = choose)
        return Screen(left, opened[(quiet / RETURN_EVERY - 1) % opened.size], again = true, choose = choose)
    }
}
