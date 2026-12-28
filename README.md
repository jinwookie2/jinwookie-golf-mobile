# Jinwookie Golf for Android

An Expo field test for arm64 Android phones. Choose Overpeck or Rockleigh and tap a tee to start. Scorecards are snapshots of the public golf API. Sign-in is required to track rounds. Sign in with your web account email and a one-time code or create an account with an email and password. Clerk verifies new email addresses. Sessions use Expo SecureStore. Sign out in My rounds. Signed-in rounds sync to the account shared with the website. Earlier rounds without an account remain on the device and are inaccessible in the app. My Bag saves clubs per account on this phone. Edit names, carry and loft or reorder the shot buttons before or during a round. Changes leave previous shots intact. Bags sync with the web account using the Clerk session and /api/bag. Deploy API PR #12 first. Offline edits persist locally and retry after 30 seconds, on foreground, or on reopening My Bag. If both copies change, choose which version to keep in My Bag. An untouched starter bag yields to an existing web bag, including an intentionally empty one.

The default public Clerk key points to the same development instance as the website. For another instance, configure EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY and enable the Native API, email codes and password registration. Never put a Clerk secret in the app.

## Test a round

1. Live GPS starts automatically in an active round. Grant precise location outdoors. Step tracking defaults on for each new round and saves totals locally. Background steps may be missed. Wait for 20 m accuracy or better. Tap a club at the ball and walk to the next position. Tap the next club or Finish shot. Cancel shot preserves the previous endpoint.
2. Choose Record walk to save a local GPS point about every 15 seconds, even while stationary. On Android, allow notifications. Lock the screen and walk for five minutes, then check the route and GPS point count. Weak fixes over 20 m are skipped. Background scheduling can delay updates. Live shot distance uses a separate, faster GPS feed.
3. Stop walk, leave the round, or finish it to stop recording. Verify that the Android notification disappears. Review completed rounds in My rounds. Delete queues removal from the account and removes the local round and associated activity.

The walk uses an Android location foreground service initiated while the app is visible. It does not request always-on location. Battery restrictions, killing the app, or rebooting may interrupt capture. GPS route mileage is approximate and includes cart travel. Route behavior requires testing on the target phone.

Round data is cached in app-private SQLite. Only scores, round metadata and shot positions sync. Walking routes remain on the device. Uninstalling clears local activity and any edits that have not synced.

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


### Round sync

Deploy the versioned rounds API before testing. A signed-in phone downloads rounds through the shared paginated history endpoint, including the original course ID and tee. The app downloads playable tees from GET /api/courses/catalog after sign-in. First use requires a connection. The SQLite cache refreshes daily and stays available offline. A new phone resumes at the active shot or first unscored hole. This phone remembers the last hole viewed.

Each edit is cached in SQLite and sent directly to the round API without a history lookup. Edits during an outstanding request share one follow-up save per round. Unacknowledged saves and deletes retry after 30 seconds and on restart. The history index loads at sign-in, on returning to the app and when you pull down to refresh on the Rounds tab. The first sync includes earlier rounds from the signed-in profile. Guest data stays inaccessible. An unacknowledged save reuses the original UUID.

My rounds asks which copy to keep if both changed. A phone-side delete requires confirmation and is conditional on the last synced version. A newer web edit restores the account copy. A web deletion leaves a choice to upload the phone copy as a new round or remove it locally.

### Offline hole maps
GPS & Shots renders SVG course diagrams. The map uses fresh GPS fixes within
1,000 yards of the green that meet the shot tracker's accuracy threshold.
Otherwise it measures from the estimated tee. Tap a target, pinch or use +/−
to zoom, drag while zoomed and reset to return to the green center.
The SQLite catalog caches maps from /api/courses/catalog?maps=1. Overpeck
ships with a fallback copy of the API seed in src/maps/overpeck.json.
Map geometry © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)
under ODbL 1.0. Tee colors are estimated from county scorecard distances.
The flag is the green center, not the current cup.

Rockleigh Red/White has maps for Red (1–9) only. White uses standard GPS and scoring.
The offline fallback src/maps/rockleigh.json is © OpenStreetMap contributors
(ODbL 1.0). Tee positions are estimated from the county scorecard.
