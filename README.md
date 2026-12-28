# ExamCheer

Notes from your people, opened one by one on your lock screen until exam morning.

A student asks a few people they trust for three short notes: one for an ordinary day, one for a bad day, and one for the morning of the exam. Each stays hidden until its moment. It works for any exam in any country.

## Where things stand

| Part | Status |
| --- | --- |
| Android app: screens, lock screen wallpaper, "Rough day" button | Built and tested on an emulator. Not yet tried on a real phone |
| Web page where people write notes | Live at https://diptej7.github.io/examcheer/ |
| Approval page and privacy policy | Drafted. No legal review yet |
| Reporting a bad note | Opens an email to us. A temporary personal address for now |

[docs/RELEASE.md](docs/RELEASE.md) has the steps left before launch, and `npm run check:release` lists the blanks.

## Try it

**On a phone:** open the newest green run under Actions, download "examcheer-apk", unzip it and install the APK.

**On a computer:** you need Node 20 or newer, Chrome and Python 3.

```sh
npm install      # once: test library, and the check before each push
npm run web      # then open http://localhost:8080
```

That page plays both sides, with a slider that moves the date. Add `?web` to the address to see what writers will see.

**The Android code:** open the `android` folder in Android Studio.

## How it works

1. Everyone agrees to the approval page before writing, adding or reading a note.
2. The student enters a name and exam date, and sends an invitation link.
3. Each person writes up to three notes in a browser, with no app or account. A parent or friend can also start here without being asked.
4. The page packs the notes into a link, which goes back in the same chat.
5. The student accepts. Each note opens on its own day, and opened ones return on quiet days.
6. From the evening before, the student chooses whose note greets them on exam morning.

### Where the notes are kept

Only on the student's phone, in the app's private storage. There is no server, account or database, and the app has no internet permission. Backup is off, so notes are lost if the phone is, but tapping the old links adds them again. A copy also stays in whatever chat carried the link. Links are hidden, **not encrypted**: see [docs/link-format.md](docs/link-format.md).

## What is here

```
web/       every screen, for the app, the public page and testing
           app.js screens · box.js which note opens when · notelink.js links
           terms.js approval page · gentle.js wording check · config.js settings
android/   the Android app: shows web/ and adds the wallpaper, sharing and storage
shared/    cases that keep the web and Android lock screen rules equal
test/      unit tests and browser tests
docs/      BRD, release steps, link format, MVP2 placeholder
```

The app shows the same screens as the web page, packed inside it, so each screen is written and tested once. Only the lock screen is drawn by Android itself.

## Tests

| Kind | What it covers | Run |
| --- | --- | --- |
| Unit | Links, which note opens when, wording checks | `npm run test:unit` |
| Browser | Approval, exam morning, blocking, drafts, bad data, accessibility | `npm run test:flow` |
| Android rules | The same lock screen cases as the web | `./gradlew testDebugUnitTest` in `android` |
| Phone | Adding a shared message, the live and still wallpapers, long notes in any script | `./gradlew connectedDebugAndroidTest` in `android` |

GitHub runs all of them on every push. When the web tests pass on `main`, the page goes live by itself. The first two also run before each push from your computer. When you fix a bug, add a test that fails without the fix. Every change is made on its own `feature/short-name` or `bug/short-name` branch and reaches `main` through a pull request.

## Using this code

There is no licence yet, so the code is public to read but not free to reuse. `android/app/test-builds.keystore` is a public key for test builds only: it lets one test build install over another without losing notes.

## Rules we keep

- An ordinary day needs no taps from the student.
- No streaks, ads, accounts or guilt.
- Never promise better marks.
