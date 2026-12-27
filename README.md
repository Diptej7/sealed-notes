# Sealed Notes

Notes from your people, opened one by one on your lock screen until exam morning.

A student asks a few people they trust for three short notes: one for an ordinary day, one for a bad day, and one for the morning of the exam. Each note stays hidden until its moment. It works for any exam in any country.

"Sealed Notes" is a working name.

## Where things stand

| Part | Status |
| --- | --- |
| Link format, and the rules for which note opens when | Works |
| Test version of the whole flow, in a web page | Works in desktop Chrome at phone size; not tried on a real phone |
| Approval page and privacy policy | Drafted; neither has had a legal review |
| Reporting a bad note | Button in place, not connected: set the address in `web/config.js` |
| Android app and lock screen wallpaper | Not started |
| Public hosting for the web page | Not set up, so links only work on your own computer |

## Try it

You need Node 20 or newer, Chrome and Python 3.

```sh
npm install                               # once: test library and the check before each push
npm test                                  # run every test
npm run web                               # serve the page on http://localhost:8080
npm run invite -- "Aarav" 2027-04-02      # in a second terminal: make an invitation link
```

Open http://localhost:8080 to play both sides: the student and the writer. The buttons marked "Test only" pass notes across without sending anything, and the slider moves the date so you can watch notes open. The last command is only needed to try the writer's side alone.

## Tests

| Kind | What it covers | Run |
| --- | --- | --- |
| Unit, `test/unit` | Links, which note opens when, wording checks | `npm run test:unit` |
| Flow, `test/flow` | The real page in Chrome: approval, exam morning, blocking, drafts, bad data, accessibility | `npm run test:flow` |

Both run before every `git push` once you have run `npm install`, and again on GitHub for every push and pull request. When you fix a bug, add a test that fails without the fix.

## How it works

1. Everyone agrees to the approval page first.
2. The student enters a name and exam date in the app and shares an invitation link.
3. Each person opens the link in a browser, with no app or account, and writes up to three notes.
4. The page packs the notes into a new link, which they send back in the same chat.
5. The student taps it and accepts. The app stores the notes and shows each one on its day.

A parent or friend can also start at step 3 without being asked.

There is no server, account or database. The notes are inside the link itself, after the `#`, which browsers do not send to the web host. They are hidden from a casual look but **not encrypted**: see [docs/link-format.md](docs/link-format.md).

## What is here

```
web/        the test version: app.js (screens), box.js (which note opens when),
            notelink.js (links), terms.js (approval page), gentle.js (wording check),
            config.js (report address), privacy.html
test/       unit and flow tests
scripts/    makes an invitation link by hand until the app exists
docs/       BRD, MVP2 placeholder and link format
```

## Read next

- [Business requirements (BRD)](docs/BRD.md): what MVP1 must do, and how we decide if it worked
- [MVP2](docs/MVP2.md): to be decided
- [Link format](docs/link-format.md): the contract between the web page and the app

## Rules we keep

- An ordinary day needs no taps from the student.
- No streaks, ads, accounts or guilt.
- Never promise better marks.
