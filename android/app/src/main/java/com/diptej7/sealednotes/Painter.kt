package com.diptej7.sealednotes

import android.content.res.Resources
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Typeface
import android.icu.text.ListFormatter
import android.text.Layout
import android.text.StaticLayout
import android.text.TextDirectionHeuristics
import android.text.TextPaint

/** Draws the lock screen picture, for both the live wallpaper and the still one. */
class Painter(private val res: Resources) {
    private val ink = Color.rgb(35, 26, 61)
    private val gold = Color.rgb(255, 211, 122)

    fun draw(canvas: Canvas, screen: Screen?) {
        val w = canvas.width.toFloat()
        val h = canvas.height.toFloat()
        val unit = minOf(w, h * 0.6f) // keeps text sensible on tablets and in landscape
        canvas.drawColor(res.getColor(R.color.night, null))

        val words = when {
            screen == null -> null
            screen.note != null -> screen.note.text
            screen.waiting.isNotEmpty() -> res.getString(R.string.waiting, ListFormatter.getInstance().format(screen.waiting))
            else -> null
        }
        val from = screen?.note?.let { if (screen.again) res.getString(R.string.again, it.from) else it.from }
        val days = when {
            screen == null -> res.getString(R.string.start)
            screen.left < 0 -> res.getString(R.string.over)
            screen.left == 0 -> res.getString(R.string.today)
            else -> res.getQuantityString(R.plurals.days_left, screen.left, screen.left)
        }
        val small = when {
            screen == null -> null
            screen.more > 0 -> res.getString(R.string.more, screen.more)
            screen.choose -> res.getString(R.string.choose)
            else -> null
        }

        // The phone draws its clock at the top and its buttons at the bottom, so stay between them.
        val top = h * 0.36f
        val bottom = h * 0.82f
        val pad = unit * 0.06f
        val cardWidth = unit * 0.88f
        val textWidth = (cardWidth - pad * 2).toInt()
        val daysText = layout(days, unit * 0.062f, gold, textWidth, bold = true)
        val smallText = small?.let { layout(it, unit * 0.038f, Color.LTGRAY, textWidth) }
        val footer = daysText.height + (smallText?.height ?: 0) + pad

        var size = unit * 0.06f
        var wordsText = words?.let { layout(it, size, ink, textWidth) }
        val fromText = from?.let { layout(it, unit * 0.044f, Color.rgb(122, 59, 0), textWidth, bold = true) }
        fun cardHeight() = wordsText?.let { it.height + pad * 2 + (fromText?.let { f -> f.height + pad * 0.6f } ?: 0f) } ?: 0f
        while (words != null && cardHeight() + footer > bottom - top && size > unit * 0.03f) {
            size *= 0.92f
            wordsText = layout(words, size, ink, textWidth)
        }

        val total = cardHeight() + footer
        var y = top + maxOf(0f, (bottom - top - total) / 2)
        val left = (w - cardWidth) / 2
        wordsText?.let {
            canvas.drawRoundRect(left, y, left + cardWidth, y + cardHeight(), pad, pad, Paint(Paint.ANTI_ALIAS_FLAG).apply { color = res.getColor(R.color.paper, null) })
            place(canvas, it, left + pad, y + pad)
            fromText?.let { f -> place(canvas, f, left + pad, y + pad * 1.6f + it.height) }
            y += cardHeight()
        }
        y += pad
        place(canvas, daysText, left + pad, y)
        smallText?.let { place(canvas, it, left + pad, y + daysText.height) }
    }

    private fun layout(text: String, size: Float, colour: Int, width: Int, bold: Boolean = false): StaticLayout {
        val paint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            textSize = size
            color = colour
            typeface = if (bold) Typeface.DEFAULT_BOLD else Typeface.DEFAULT
        }
        return StaticLayout.Builder.obtain(text, 0, text.length, paint, width)
            .setAlignment(Layout.Alignment.ALIGN_CENTER)
            .setTextDirection(TextDirectionHeuristics.FIRSTSTRONG_LTR)
            .setLineSpacing(0f, 1.12f)
            .build()
    }

    private fun place(canvas: Canvas, text: StaticLayout, x: Float, y: Float) {
        canvas.save()
        canvas.translate(x, y)
        text.draw(canvas)
        canvas.restore()
    }
}
