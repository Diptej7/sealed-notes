package com.diptej7.sealednotes

import org.json.JSONArray
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import java.io.File
import java.time.LocalDate

class NoteRulesTest {
    private val cases = JSONArray(File("../../shared/lockscreen-cases.json").readText())

    @Test fun `gives the same answers as the web version`() {
        assert(cases.length() > 10)
        for (i in 0 until cases.length()) {
            val case = cases.getJSONObject(i)
            val name = case.getString("name")
            val want = case.getJSONObject("expect")
            val got = NoteRules.lockScreen(NoteRules.parse(case.getJSONObject("box").toString())!!, LocalDate.parse(case.getString("today")))
            assertEquals(name, want.getInt("left"), got.left)
            assertEquals(name, if (want.isNull("note")) null else want.getString("note"), got.note?.key)
            assertEquals(name, want.getInt("more"), got.more)
            assertEquals(name, want.getJSONArray("waiting").let { w -> List(w.length()) { w.getString(it) } }, got.waiting)
            assertEquals(name, want.getBoolean("again"), got.again)
            assertEquals(name, want.getBoolean("choose"), got.choose)
        }
    }

    @Test fun `exam morning stays quiet until five`() {
        val case = (0 until cases.length()).map { cases.getJSONObject(it) }.first { it.getString("name") == "exam day, chosen" }
        val box = NoteRules.parse(case.getJSONObject("box").toString())!!
        assertNull(NoteRules.at(box, box.date.atTime(4, 59)).note)
        assertEquals("reply0002-morning", NoteRules.at(box, box.date.atTime(5, 0)).note?.key)
    }

    @Test fun `damaged data never crashes the wallpaper`() {
        for (bad in listOf(null, "", "null", "7", "{}", """{"date":"soon","notes":[]}""", """{"date":"2027-04-02","notes":[{"key":1}]}""")) assertNull(bad, NoteRules.parse(bad))
    }
}
