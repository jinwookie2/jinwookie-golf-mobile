# Jinwookie Golf for Android

An Expo field test for arm64 Android phones. An internet connection is required throughout the app. Sign in with your web account email and a one-time code or create an account with an email and password. Clerk verifies new email addresses. Sessions use Expo SecureStore. Sign out in Account.

My Bag uses the same clubs as your web account. Edit names, carry and loft or reorder the shot buttons before or during a round. Changes leave previous shots intact. A starter set is created only when the account has no bag.


The default public Clerk key points to the same development instance as the website. For another instance, configure EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY and enable the Native API, email codes and password registration. Never put a Clerk secret in the app.

## Test a round

1. Live GPS starts automatically in an active round. Grant precise location outdoors. Wait for 20 m accuracy or better. Tap a club at the ball and walk to the next position. Tap the next club or Finish shot. Cancel shot preserves the previous endpoint.
2. Choose Record walk to save a local GPS point about every 15 seconds, even while stationary. On Android, allow notifications. Lock the screen and walk for five minutes, then check the route and GPS point count. Weak fixes over 20 m are skipped. Background scheduling can delay updates. Live shot distance uses a separate, faster GPS feed.
3. Stop walk, leave the round, or finish it to stop recording. Verify that the Android notification disappears. Review completed rounds in My rounds. Deleting a round removes its local activity after the account confirms deletion.

The walk uses an Android location foreground service initiated while the app is visible. It does not request always-on location. Battery restrictions, killing the app, or rebooting may interrupt capture. GPS route mileage is approximate and includes cart travel. Route behavior requires testing on the target phone.

Scores, round metadata and shot positions are saved to your account. Walking routes stay on the device and are removed on uninstall.

## Build and install

Use Node 24, JDK 17, Android SDK 36, and the NDK requested by Expo SDK 54. Run npm ci, npm run typecheck, npm test, then npm run bundle. Use a native build to test background location.

For a standalone test APK run the Android test APK workflow or build locally.

```sh
npx expo prebuild --platform android --no-install
cd android
NODE_ENV=production ./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a
adb install -r app/build/outputs/apk/release/app-release.apk
```

Use only trusted test builds. Expo prebuild uses a development signing key in this project. Replace it with private signing credentials before store distribution. No Google Play account or Metro server is required for sideloading the bundled build.

### iPhone and simulator

The Android and iOS builds share the React Native screens. On a Mac with Xcode, CocoaPods and Node 24, run npm ci and npm run ios. Use npm run ios -- --device for a connected iPhone with an Apple development team configured. The simulator workflow produces a zipped .app for a compatible Mac simulator. It cannot be installed on an iPhone. Physical distribution needs a signed device build.

Use a physical iPhone for GPS testing. Start Record walk in the foreground with precise location enabled. iOS displays the location indicator while recording. Test locking the screen, pausing, resuming and ending the walk. Force quitting can lose unsampled activity.

### Scoring and scorecard

GPS & Shots opens first. Choose Scoring to record strokes, fairways, greens in regulation, putts, chips, greenside bunker shots and penalties. Include penalties in strokes. Zero records an observed count, while a dash means untracked. Clear hole score leaves GPS shots intact.

Tap a scorecard row to inspect that hole. Front and back totals use the full tee yardage and par. Score relative to par uses only scored holes. Fairway accuracy excludes par 3s. Finished scores are read-only on mobile.

### Round history and missed shots

Review a saved round and select a hole in GPS & Shots. A dot marks holes with recorded distances. Tap a shot to change its club, remove it or insert a missed shot. Select a recorded walking position or estimate a percentage along the shot line. Use Recover from walk to pick a start and end on one uninterrupted walk. The trail covers the round, so check the time and hole before saving. Finish from walk can supply a missing endpoint. Estimates are labeled and shot edits leave the score unchanged. Undo the last edit before leaving the hole. Walks stay on this device.

### Google and appearance

Enable Google for sign-in and signup in the same Clerk instance as the web app. Enable the Native API and add `com.jinwookie2.golf://oauth-native-callback` to Clerk’s allowed mobile redirect URLs. Rebuild the native app after changing the scheme. Google sign-in opens the system browser and returns to the app. Test successful return and cancellation on each platform. Email verification remains available.

The sun or moon in the header switches between the web palettes. The selection is stored on this device and defaults to dark.


### Account data

Opening New round fetches playable tees directly from GET /api/courses/catalog each time. A round starts only after the server confirms creation. Round history loads at sign-in, on returning to the app and when you pull down on the Rounds tab.

Each round or bag change requires server confirmation. If a request fails or another device changed the same data, reload the account and check the latest values before making further edits. The app does not queue changes for later upload.

Before upgrading, sync any pending edits with the previous app version. This version only displays account data and leaves older unsent edits on the device.
