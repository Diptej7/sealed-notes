# Link format, version 1

The web page writes these links and the Android app reads them. Both must follow this page. The reference code is [`web/notelink.js`](../web/notelink.js).

Everything after the `#` is JSON, encoded as UTF-8 and then base64url without `=` padding.

## Invitation, student to writer: `#a=`

| Field | Meaning | Rule |
| --- | --- | --- |
| `v` | Version | `1` |
| `to` | Student's first name or nickname | 1 to 30 characters |
| `d` | Exam date | `YYYY-MM-DD`, a real date |

## Notes, writer to student: `#n=`

| Field | Meaning | Rule |
| --- | --- | --- |
| `v` | Version | `1` |
| `id` | Random ID for this set of notes | 8 to 32 of `a-z0-9` |
| `w` | Random ID for the writer's browser, used for blocking | 8 to 32 of `a-z0-9` |
| `to` | Student's name, from the invitation or typed by a writer who sends first | 1 to 30 characters |
| `from` | Writer's name | 1 to 30 characters |
| `ordinary`, `bad`, `morning` | The notes | Up to 140 characters each, at least one present |

## Rules for any reader

- Reject damaged data, an unknown version or a missing required field. Show "This link looks cut off".
- Ignore fields you do not know.
- Treat every value as plain text. Remove control characters, text-direction overrides and invisible fillers, trim stacks of accents, and cut to length again. Keep joiners (U+200C, U+200D), which Hindi, Persian and emoji need. Never trust that the page did it.
- Use `id` to ignore a reply that was already added.
- Refuse a reply whose `w` the student has blocked.
- Show who it is from and ask before adding.
- There is no exam date in a notes link. The student's own app knows it, or asks for it.

"Characters" means Unicode code points, so one family emoji counts as several.

## Not encrypted

Anyone who has the link can decode the notes. Sealing hides them from a casual look and nothing more. The notes also stay in whatever chat carried them. Browsers do not send the part after `#` to the web host.

## Link length

Measured with a short web address, short names and three notes:

| Notes | Characters in the link |
| --- | --- |
| English, 60 characters each | 420 |
| English, 140 each | 740 |
| Hindi, 140 each | 1,860 |
| Emoji, 140 each | 2,420 |

With the longest names as well, emoji links stay under 3,000. How chat apps treat links this long has not been tested.
