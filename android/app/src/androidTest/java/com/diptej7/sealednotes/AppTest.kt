package com.diptej7.sealednotes

import android.app.WallpaperManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.os.SystemClock
import android.util.Base64
import androidx.test.core.app.ActivityScenario
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import java.io.File
import java.time.LocalDate
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

/** Runs on a real or emulated phone. */
@RunWith(AndroidJUnit4::class)
class AppTest {
    private val context: Context = ApplicationProvider.getApplicationContext()
    private val device = InstrumentationRegistry.getInstrumentation().uiAutomation
    private val store = Store(context)

    @Before fun clean() {
        store.clear()
        device.executeShellCommand("input keyevent KEYCODE_WAKEUP").close()
        device.executeShellCommand("wm dismiss-keyguard").close()
    }

    @Test fun a_shared_message_becomes_three_sealed_notes() {
        val message = "I've sealed some notes for you: https://example.test/#n=" + pack(
            """{"v":1,"id":"reply0001","w":"writer001","to":"Aarav","from":"पापा","ordinary":"घर जल्दी आना","bad":"I was there","morning":"Dinner is at eight"}""")
        val intent = Intent(context, MainActivity::class.java).setAction(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, message)
        ActivityScenario.launch<MainActivity>(intent).use { app ->
            app.until("!document.getElementById('terms').hidden")
            app.js("agreeBox.click(); agree.click()")
            app.until("!document.getElementById('receive').hidden")
            picture("1-receive")
            app.js("document.getElementById('accept').click()")
            app.until("!document.getElementById('setup').hidden")
            app.js("document.getElementById('date').value='${LocalDate.now().plusDays(9)}'; document.querySelector('#setupForm button').click()")
            app.until("!document.getElementById('box').hidden")
            picture("2-my-notes")
            val notes = JSONObject(store.get("box")!!).getJSONArray("notes")
            assertEquals(3, notes.length())
            assertEquals("पापा", notes.getJSONObject(0).getString("from"))
            assertEquals("0", app.js("document.querySelectorAll('.testOnly:not([hidden])').length"))

            app.js("document.getElementById('rough').click()")
            app.until("document.getElementById('roughWords').textContent === 'I was there'")

            // Back closes nothing here, and "Delete everything" really empties the phone's copy.
            app.js("document.getElementById('wipe').click(); document.getElementById('wipe').click()")
            app.until("!document.getElementById('home').hidden")
            assertTrue(store.prefs.all.isEmpty())
        }
    }

    @Test fun the_live_wallpaper_shows_todays_note() {
        store.set("box", box(LocalDate.now().plusDays(9), "ordinary", "You hum when you solve maths. I can hear it from the next room."))
        val manager = WallpaperManager.getInstance(context)
        // Normally the person taps "Set wallpaper". A test has to use the system's own way in.
        device.executeShellCommand("settings put global hidden_api_policy 1").close()
        SystemClock.sleep(1000)
        device.adoptShellPermissionIdentity("android.permission.SET_WALLPAPER_COMPONENT")
        try {
            WallpaperManager::class.java.getMethod("setWallpaperComponent", ComponentName::class.java).invoke(manager, ComponentName(context, NotesWallpaper::class.java))
        } finally {
            device.dropShellPermissionIdentity()
        }
        waitFor("our wallpaper to be active") { manager.wallpaperInfo?.packageName == context.packageName }
        device.executeShellCommand("input keyevent KEYCODE_HOME").close()
        waitFor("the note on the home screen") { paperPixels(device.takeScreenshot()) > 5000 }
        picture("3-live-home")
        device.executeShellCommand("input keyevent KEYCODE_SLEEP").close()
        SystemClock.sleep(2000)
        device.executeShellCommand("input keyevent KEYCODE_WAKEUP").close()
        SystemClock.sleep(3000)
        picture("4-live-lock")
    }

    @Test fun the_still_picture_can_be_set_and_removed() {
        store.set("box", box(LocalDate.now().plusDays(9), "ordinary", "Hello"))
        assertTrue(StillPicture.turnOn(context))
        assertTrue(StillPicture.isOn(context))
        assertTrue(WallpaperManager.getInstance(context).getWallpaperId(WallpaperManager.FLAG_LOCK) > 0)
        StillPicture.turnOff(context)
        StillPicture.removePicture(context)
    }

    @Test fun long_notes_in_any_script_fit_on_small_and_large_screens() {
        val long = mapOf("hindi" to "तुमने हार नहीं मानी और ".repeat(6), "arabic" to "بالتوفيق يا حبيبتي (GCSE Maths). ".repeat(5), "word" to "W".repeat(140))
        for ((name, text) in long) for ((w, h) in listOf(480 to 800, 1080 to 2400, 1600 to 2560)) {
            val picture = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
            Painter(context.resources).draw(Canvas(picture), Screen(9, Note("k", "Mum", "ordinary", text.take(140), LocalDate.now(), false)))
            val paper = rows(picture)
            assertTrue("$name $w: card starts at ${paper.first()}", paper.first() >= h * 0.35)
            assertTrue("$name $w: card ends at ${paper.last()}", paper.last() <= h * 0.80)
            if (w == 1080) save("5-$name", picture)
        }
    }

    // ---- helpers ----
    private fun box(date: LocalDate, kind: String, text: String) =
        """{"v":2,"name":"Aarav","date":"$date","morningKey":null,"seen":[],"blocked":[],"notes":[{"key":"a-$kind","writer":"writer001","from":"Papa","kind":"$kind","text":"$text","day":"${LocalDate.now()}","openedOn":null,"early":false,"hidden":false}]}"""

    private fun pack(json: String) = Base64.encodeToString(json.toByteArray(), Base64.URL_SAFE or Base64.NO_WRAP or Base64.NO_PADDING)

    private fun ActivityScenario<MainActivity>.js(code: String): String {
        val done = CountDownLatch(1)
        var answer = ""
        onActivity { it.web.evaluateJavascript(code) { value -> answer = value; done.countDown() } }
        assertTrue("no answer to: $code", done.await(10, TimeUnit.SECONDS))
        return answer
    }

    private fun ActivityScenario<MainActivity>.until(code: String) = waitFor(code) { js("(() => { try { return $code } catch { return false } })()") == "true" }

    private fun waitFor(what: String, check: () -> Boolean) {
        val end = SystemClock.uptimeMillis() + 30_000
        while (!check()) {
            if (SystemClock.uptimeMillis() > end) { picture("failed"); throw AssertionError("Timed out waiting for: $what") }
            SystemClock.sleep(300)
        }
    }

    private fun isPaper(colour: Int) = colour == context.getColor(R.color.paper)
    private fun pixels(b: Bitmap) = b.copy(Bitmap.Config.ARGB_8888, false).let { c -> IntArray(c.width * c.height).also { c.getPixels(it, 0, c.width, 0, 0, c.width, c.height) } }
    private fun paperPixels(b: Bitmap) = pixels(b).count(::isPaper)
    private fun rows(b: Bitmap) = pixels(b).withIndex().filter { isPaper(it.value) }.map { it.index / b.width }.distinct()

    private fun picture(name: String) = device.takeScreenshot()?.let { save(name, it) }
    private fun save(name: String, picture: Bitmap) {
        val folder = InstrumentationRegistry.getArguments().getString("additionalTestOutputDir") ?: return
        File(folder).mkdirs()
        File(folder, "$name.png").outputStream().use { picture.compress(Bitmap.CompressFormat.PNG, 100, it) }
    }
}
