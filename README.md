# Jinwookie Golf for Android

An offline Expo field test for arm64 Android phones. Choose Overpeck or Rockleigh and tap a tee to start. Scorecards are snapshots of the public golf API. The app uses a standard club list and saves separate local rounds. It does not sign into the website or sync with Neon.

## Test a round

1. Enable GPS outdoors and grant precise location. Wait for 20 m accuracy or better. Tap a club at the ball and walk to the next position. Tap the next club or Finish shot. Cancel shot preserves the previous endpoint.
2. Choose Record walk for optional route logging. Allow notifications and physical activity. On supported phones the step counter measures changes since its first sensor event. Without activity permission you can still record GPS. Lock the screen and walk for five minutes. Open the app and check that the route and count advanced. The live GPS switch is independent of walk recording.
3. Stop walk, leave the round, or finish it to stop recording. Verify that the Android notification disappears. Review completed rounds in My rounds. Delete removes the local round and associated activity.

The walk uses an Android location foreground service initiated while the app is visible. It does not request always-on location. Battery restrictions, killing the app, or rebooting may interrupt capture. GPS route mileage is approximate and includes cart travel. Step and route behavior requires testing on the target phone.

Round data and precise coordinates are stored in app-private SQLite and step totals in private preferences. Android backup is disabled. Uninstalling clears this data. No account recovery is available.

## Build and install

Use Node 24, JDK 17, Android SDK 36, and the NDK requested by Expo SDK 54. Run npm ci, npm run typecheck, npm test, then npm run bundle. Expo Go cannot load the native step module.

For a standalone test APK run the Android test APK workflow or build locally.

```sh
npx expo prebuild --platform android --no-install
cd android
NODE_ENV=production ./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a
adb install -r app/build/outputs/apk/release/app-release.apk
```

Use only trusted test builds. Expo prebuild uses a development signing key in this project. Replace it with private signing credentials before store distribution. No Google Play account or Metro server is required for sideloading the bundled build.
