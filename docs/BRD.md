# Business requirements: Sealed Notes MVP1

Owner: Diptej · Version 0.1 · 27 December 2026 · Status: draft for review

## 1. The short version

Students preparing for a big exam often feel alone and reach for their phone without thinking. Sealed Notes puts a few words from people who care about them on the screen they already look at. The last notes open on exam morning.

**Goal:** launch on Google Play by 31 January 2027 and reach 1,000 installs by 31 March 2027.

**The promise:** "You're not doing this alone." We never promise better marks. A [UK trial with 3,779 students](https://educationendowmentfoundation.org.uk/projects-and-evaluation/projects/texting-students-and-study-supporters) sent weekly texts to students or their chosen supporters and found no improvement in pass rates.

## 2. Who it is for

| Person | What they need | What we ask of them |
| --- | --- | --- |
| **Student**, 13 or older, any exam, Android phone | To feel someone is with them, without another app to manage | Under 60 seconds of setup, one message to send, one tap per reply |
| **Writer**: parent, friend, teacher, sibling | An easy way to say something that helps | Up to three notes on a web page, no app or account |

A classmate can be both, so classmates are the most likely source of new installs.

## 3. Why we think it could work

This is early evidence: about 10 Reddit threads read closely, and Play Store listings read on 27 December 2026.

- Repeat-year students describe [loneliness](https://www.reddit.com/r/JEENEETards/comments/1oogyj4/loneliness_during_drop_year/), and GRE students with jobs [look for company](https://www.reddit.com/r/GRE/comments/1srhluq/gre_prep_fulltime_job_burnout_looking_for_study/).
- Asked what motivates them, some JEE students named [their parents](https://www.reddit.com/r/JEENEETards/comments/106ig0e/share_a_picturevideo_that_gets_you_motivated_to/).
- [LockLove](https://play.google.com/store/apps/details?id=com.locklove.app), which puts a partner's messages on the lock screen, has about 11,700 installs in nearly nine months and a 4.8 rating from 114 ratings.
- We found no exam version on Google Play.

## 4. What MVP1 must do

**Must** means we do not launch without it. **Should** is the first thing to cut if time runs short.

### Setting up and asking

| ID | Requirement | Done when | Level |
| --- | --- | --- | --- |
| R1 | The student enters a first name or nickname and an exam date. Exam name is free text and optional. No exam list is built in. | 5 students finish in a median of under 60 seconds | Must |
| R2 | The app offers a ready-written message with the invitation link, and suggests five people including two classmates. | It opens the phone's share menu with the text filled in | Must |
| R3 | The student can write the same three notes to themselves. | The app is useful with no replies at all | Must |

### Writing

| ID | Requirement | Done when | Level |
| --- | --- | --- | --- |
| R4 | A writer can leave one to three notes of up to 140 characters, in any language, without an app or account. | It works on Android and iPhone browsers | Must |
| R5 | Each note has a specific prompt, not a blank box. | All three prompts are shown | Must |
| R6 | The page suggests a softer angle when wording adds pressure, but never blocks it. | English only in MVP1 | Should |

### Receiving

| ID | Requirement | Done when | Level |
| --- | --- | --- | --- |
| R7 | Tapping a reply shows who it is from and asks before adding it, without revealing the notes. | Tapping the same reply twice adds it once | Must |
| R8 | Ordinary notes are spread evenly over the days left. Other days show only the days left. | A late reply changes future days only | Must |
| R9 | "Rough day" opens one bad-day note, from the app or a home screen widget. If none are left, it says so kindly. | Two taps at most from the home screen | Must; widget is Should |
| R10 | Exam-morning notes open at 5:00 on the exam date in the phone's own time. One shows on the lock screen and the rest in the app. | Correct after a restart and a time zone change | Must |
| R11 | The lock screen updates by itself. Where live wallpaper is not supported, a still image is used and the student is warned first. | Tested on Xiaomi, Samsung and one of Oppo, Vivo or Realme | Must |

### Staying safe

| ID | Requirement | Done when | Level |
| --- | --- | --- | --- |
| R12 | The student can read any note early, hide it for good, or block a writer. | Each takes three taps or fewer | Must |
| R13 | The app has terms of use and an in-app way to report a note. | Meets [Google's rules for content from other people](https://support.google.com/googleplay/android-developer/answer/9876937?hl=en) | Must |
| R14 | Notes stay on the phone. The app has no account, ads, trackers or internet permission. | Checked in the final build | Must |
| R15 | "Delete everything" removes all notes and settings. | Nothing is left after a restart | Must |
| R16 | The app never shows marks, ranks, streaks or guilt. | Reviewed on every screen | Must |

## 5. Not in MVP1

Voice or photo notes, more than one exam date, gifts started by the writer, group collections, an iPhone app, payments, a server, study planning and exam-specific content. Some of these are in the [MVP2 plan](MVP2.md).

## 6. How we decide if it worked

With no trackers, we use Play Console numbers and by asking people.

| When | Check | Go on if | If not |
| --- | --- | --- | --- |
| **By 31 December** | 5 students each message 5 people, including 2 classmates | At least 13 of 25 send all three notes within two days, and at least 3 of 10 classmates ask for their own | Rework the ask before building more |
| **28 February** | Installs so far | About 400 is on track | Under 150: change the message, not the features |
| **31 March** | Installs, how many still have it, rating | 1,000 installs, 40% still have it, rating 4.2 or more | Fix the top complaint, or stop |

These limits are our own judgement, not industry figures.

## 7. Dates

| Dates | Work |
| --- | --- |
| 27–31 Dec | Student test, Play developer account, bare wallpaper on real phones |
| 1–6 Jan | Working app: setup, adding replies, schedule, wallpaper |
| 7–23 Jan | Submit on 7 January; closed test with 15 or more testers, running by 9 January |
| 23–30 Jan | Google review |
| 31 Jan | Launch |

Google requires new personal accounts to have [12 testers opted in for 14 days in a row](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en). The plan assumes about 12 hours of work a week.

**If time runs short, cut in this order:** wording check, widget. Never cut section 4's safety items or the phone testing.

## 8. Risks

| Risk | What we do |
| --- | --- |
| Nobody replies, or asking feels awkward | Test first; specific prompts; notes to yourself |
| Notes add pressure. Childline says many young people feel [most exam pressure comes from family](https://www.nhs.uk/mental-health/children-and-young-adults/advice-for-parents/help-your-child-beat-exam-stress/) | Gentle prompts, read early, hide, block |
| Someone sends a cruel note | Sender shown before adding; block and report |
| Lock screen behaves differently by brand | Test in the first week; still-image fallback |
| Long links break in some chat apps | A typical English reply is about 390 characters, the longest possible about 2,700. Test by hand in WhatsApp, Telegram and SMS |
| Someone else reads the link | It is hidden, not encrypted. Say so plainly in the app |
| Users leave after the exam | Expected. MVP2 deals with what happens next |

## 9. Open decisions

1. Which test phones can you borrow, and which 5 students can you ask?
2. Is 12 hours a week realistic in January?
3. What is the final name? Our Play search found no app called exactly "Sealed Notes", but trademarks have not been checked. [Gullak](https://play.google.com/store/apps/details?id=com.sanket0x.gullak) calls itself a "sealed note jar".
4. Where will the web page live? It needs a public address. For replies to open straight in the app, we must control the root of that address.
