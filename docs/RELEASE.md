# Getting to Google Play

## 1. Fill in the blanks

`npm run check:release` lists what is missing. At the moment that is:

- **The web address.** The `web/` folder needs a public https address. GitHub Pages works, but on a free GitHub plan the repo must be public. Put the address in `WEB_ADDRESS`.
- **The report address.** Put an email you will check in `REPORT_EMAIL`, and in `web/privacy.html`.
- **A legal read** of the approval page and privacy policy. Then remove the word "Draft" from both.

Decide on the final name and `APP_ID` now. The ID can't change after the first upload.

## 2. Try it on real phones

Install the APK from the newest green run under **Actions**, in "sealed-notes-apk". Check on a Xiaomi or POCO, a Samsung, and an Oppo, Vivo or Realme:

- [ ] The live wallpaper shows on the lock screen. If not, "My lock screen didn't change" works.
- [ ] The words clear the clock, the fingerprint area and any buttons.
- [ ] A new day changes the picture without opening the app, also after a restart.
- [ ] A reply sent through WhatsApp opens, both by tapping the link and by sharing the message to the app.
- [ ] TalkBack reads each screen.

## 3. Sign it

In Android Studio, open the `android` folder and choose Build, Generate Signed App Bundle. It will help you make a signing key. **Keep the key file and its passwords somewhere safe and never add them to this repo.** `.gitignore` already leaves key files out.

## 4. Make links open straight in the app

Without this, the web page's "Open in the app" button and sharing still work. To skip the web page:

1. In Play Console, find your app signing certificate's SHA-256 fingerprint.
2. Publish `/.well-known/assetlinks.json` at the root of the web address, naming the app ID and that fingerprint. [Google's guide](https://developer.android.com/training/app-links/configure-assetlinks) has the format.

A GitHub Pages project address can't do this on its own, because the file must sit at the root of the domain.

## 5. Closed test, then launch

New personal accounts need [12 testers opted in for 14 days in a row](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en). In the Play forms: the app has content from other people, no ads, collects no data, and is for ages 13 and up.
