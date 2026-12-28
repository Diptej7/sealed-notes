# Working on ExamCheer

We use GitHub Flow: `main` is always ready to release, and every change reaches it through a pull request.

1. **Branch.** Start from the latest `main`. Use `feature/short-name` for anything new or changed and `bug/short-name` for a fix. One feature or bug per branch. Never commit or push to `main`.
2. **Build and test.** Add tests with the change. A bug fix includes a test that fails without it. `npm test` must pass before pushing.
3. **Commit.** Small commits with a short message that says what changes, such as "Fix the date on the widget". No passwords or keys.
4. **Pull request.** Say what changed, why, how it was tested, and anything Diptej should try himself.
5. **Review.** All checks must be green. Diptej reviews and merges. Claude never merges. Changes he asks for go on the same branch.
6. **After merging.** The web page goes live by itself. Delete the branch.
7. **Release.** Raise the version, tag it on `main` as `v1.0.0`, and follow `docs/RELEASE.md`. Version numbers go fix, feature, major: `1.0.1`, `1.1.0`, `2.0.0`.
