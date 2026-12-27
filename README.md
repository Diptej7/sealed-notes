# Sealed Notes

Notes from your people, opened one by one on your lock screen until exam morning.

A student asks a few people they trust for three short notes: one for an ordinary day, one for a bad day, and one for the morning of the exam. Each note stays hidden until its moment. It works for any exam in any country.

"Sealed Notes" is a working name.

## Where things stand

| Part | Status |
| --- | --- |
| Link format that carries the notes | Works, 9 automated tests |
| Web page where people write their notes | Works in desktop Chrome at phone size; not tried on a real phone |
| Android app and lock screen wallpaper | Not started |
| Hosting for the web page | Not set up |

## Try it

You need Node 20 or newer and Python 3. There is nothing to install.

```sh
npm test                                  # run the tests
npm run web                               # serve the page on http://localhost:8080
npm run invite -- "Aarav" 2027-04-02      # in a second terminal: make an invitation link
```

Open the link that the last command prints, write some notes and copy the result.

## How it works

1. The student enters a name and exam date in the app and shares an invitation link.
2. Each person opens the link in a browser, with no app or account, and writes up to three notes.
3. The page packs the notes into a new link, which they send back in the same chat.
4. The student taps it. The app stores the notes and shows each one on its day.

There is no server, account or database. The notes are inside the link itself, after the `#`, which browsers do not send to the web host. They are hidden from a casual look but **not encrypted**: see [docs/link-format.md](docs/link-format.md).

## What is here

```
web/        the page people write on, plus the link code it shares with the tests
test/       tests for the link format and the wording check
scripts/    makes an invitation link by hand until the app exists
docs/       BRD, MVP2 plan and link format
```

## Read next

- [Business requirements (BRD)](docs/BRD.md): what MVP1 must do, and how we decide if it worked
- [MVP2 plan](docs/MVP2.md): what comes next, and what must be true first
- [Link format](docs/link-format.md): the contract between the web page and the app

## Rules we keep

- An ordinary day needs no taps from the student.
- No streaks, ads, accounts or guilt.
- Never promise better marks.
