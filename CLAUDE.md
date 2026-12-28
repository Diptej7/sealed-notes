# Working on ExamCheer

- Never commit or push to `main`. Make every change on its own branch, started from the latest `main`, and open a pull request for Diptej.
- Name branches by type: `feature/short-name` for anything new or changed, `bug/short-name` for a fix. One feature or bug per branch.
- A `bug/` branch includes a test that fails without the fix.
- Diptej reviews and merges. Don't merge a pull request yourself.
- Run `npm test` before pushing. Pushing also runs it.
- Anything merged into `main` goes live on the public web page.
