# GU-DESK for Android

A small app that opens the live website full screen. When the website changes, the app changes too.

To build it you need Java 17, Gradle 8.14 and the Android SDK. Set `GUDESK_KEY` (path of the signing key) and `GUDESK_KEY_PASSWORD`, then run `gradle assembleRelease` in this folder. The APK is in `app/build/outputs/apk/release/`.

The signing key is private and is never committed. Without the same key, phones do not accept an update. Raise `versionCode` for every new APK.

The app fills the whole screen only while `https://gudesk-web.vercel.app/.well-known/assetlinks.json` lists its package name and key fingerprint. Otherwise the browser's address bar shows at the top.

The app is downloaded from the website at `/GU-DESK.apk`. After building a new version, copy the APK to `frontend/public/GU-DESK.apk`.
