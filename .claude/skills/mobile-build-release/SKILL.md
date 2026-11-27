---
name: mobile-build-release
description: Run and build UtangMoto for Android - Expo Go during development, app.json/app.config settings (name, Android package, icon, splash, camera permission), version numbers, and building an installable APK with EAS Build. Use when asked to run the app on a phone, build or share an APK, bump the version, or change the app name, icon or permissions.
---

# Running and building (UtangMoto, Android only)

UtangMoto is **Android only** and ships as an **APK** built with EAS. There's no iOS build, no Play Store release and no OTA updates. Don't set any of these up unless the student asks.

## During development: Expo Go
- `npx expo start`, then scan the QR code with the Expo Go app on the Android phone. The phone and the computer must be on the same Wi-Fi; otherwise use `npx expo start --tunnel`.
- Every package must work in Expo Go (all of the brief's packages do). If a change would need a development build or `npx expo prebuild`, stop and ask instead. The brief says not to eject.
- Clear the bundler cache if things look stale: `npx expo start -c`.

## App config (`app.json`)
- `name`: `"UtangMoto"`. `slug`: `"utangmoto"`.
- `android.package`: a reverse-DNS id such as `"com.<studentname>.utangmoto"`. Ask the student for it once and **don't change it later**: Android treats a new package as a different app, and the data on the phone wouldn't carry over.
- `version` (shown to users, e.g. `"1.0.0"`) and `android.versionCode` (an integer that goes up with every APK the student installs over an older one).
- Icon: `assets/icon.png` (1024x1024) and `android.adaptiveIcon` (foreground image + `backgroundColor`). Splash via the `expo-splash-screen` plugin config.
- Permissions: only what the app uses. Set the camera and photo text in the `expo-image-picker` plugin config, e.g. `"cameraPermission": "UtangMoto uses the camera to take customer photos."`. Leave out location, microphone and contacts.

## Building the APK with EAS
1. One-time setup: `npm install -g eas-cli`, `eas login` (free Expo account), `eas build:configure`.
2. `eas.json`, with the profile from the brief:
   ```json
   {
     "build": {
       "apk": {
         "android": { "buildType": "apk" }
       }
     }
   }
   ```
3. Build: `eas build -p android --profile apk`. It runs on EAS servers (free tier, there may be a queue) and gives back a download link for the `.apk`.
4. Install: open the link on the phone, download, and allow "Install unknown apps" for the browser when Android asks.

Let EAS create and keep the Android signing key. Installing a new APK over an older one only works if it's signed with the same key and has a higher `versionCode`. Otherwise the owner would have to uninstall, which **deletes all their utang data**, so tell them to back up first.

Ask before running `eas build`: it uses the student's Expo account build quota.

## Milestone 10 checklist (before the final APK)
1. `npm test` and `npx tsc --noEmit` pass.
2. Responsive check (see the mobile-review skill): a 360 dp phone, a large phone, and a tablet or emulator ≥ 600 dp, each in portrait and landscape and at the largest font size.
3. Bump `version` and `versionCode`.
4. `eas build -p android --profile apk`. Install the APK on a real phone and run the full flow with made-up data: sign up, add a customer with a photo, new utang with a signature, payment, correction, back up, restore.
5. Commit with a clear message (e.g. `Milestone 10: responsive checks and APK build`).
