# Getting to Google Play

## 1. Fill in the blanks

`npm run check:release` lists what is missing. At the moment that is:

- **A legal read** of the approval page and privacy policy. Then remove the word "Draft" from both.

These work today but are temporary. Change them before launch:

- **The name and `APP_ID`.** Now ExamCheer and `com.diptej7.examcheer`. Check the Indian trademark register first, because the ID can't change after the first upload.
- **The web address.** It is on GitHub Pages. Buy a domain, renew it automatically and put it in `WEB_ADDRESS`. Old links stop working when it changes.
- **The report address.** Replace the personal email in `web/config.js` and `web/privacy.html` with an inbox made for this.

## 2. Try it on real phones

Install the APK from the newest green run under **Actions**, in "examcheer-apk". Check on a Xiaomi or POCO, a Samsung, and an Oppo, Vivo or Realme:

- [ ] The live wallpaper shows on the lock screen. If not, "My lock screen didn't change" works.
- [ ] The words clear the clock, the fingerprint area and any buttons.
- [ ] A new day changes the picture without opening the app, also after a restart.
- [ ] A reply sent through WhatsApp opens, both by tapping the link and by sharing the message to the app.
- [ ] TalkBack reads each screen.

## 3. Sign it

In Android Studio, open the `android` folder and choose Build, Generate Signed App Bundle. It will help you make a signing key. **Keep the key file and its passwords somewhere safe and never add them to this repo.** `.gitignore` leaves key files out, except the public one used for test builds. Testers must uninstall a test build before installing from Play, which removes their notes, so ask them to keep the messages.

## 4. Make links open straight in the app

Without this, the web page's "Open in the app" button and sharing still work. To skip the web page:

1. In Play Console, find your app signing certificate's SHA-256 fingerprint.
2. Publish `/.well-known/assetlinks.json` at the root of the web address, naming the app ID and that fingerprint. [Google's guide](https://developer.android.com/training/app-links/configure-assetlinks) has the format.

A GitHub Pages project address can't do this on its own, because the file must sit at the root of the domain.

## 5. Closed test, then launch

New personal accounts need [12 testers opted in for 14 days in a row](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en). In the Play forms: the app has content from other people, no ads, collects no data, and is for ages 13 and up.
