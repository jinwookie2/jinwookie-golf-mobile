import { prepareRounds } from "./profiles";
import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";
import { openDatabaseSync } from "expo-sqlite";
import { requireNativeModule } from "expo";
import { Pedometer } from "expo-sensors";
import { PermissionsAndroid, Platform } from "react-native";
import { gpsAccuracy } from "./accuracy";
import type { Mark } from "./shots";

import { iosSteps } from "./iosSteps";
const task = "golf-walk";
export const db = openDatabaseSync("golf.db");
db.execSync(`
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS walk(id TEXT, segment INTEGER, at INTEGER, lat REAL, lng REAL, accuracy REAL, PRIMARY KEY(id,at));
CREATE TABLE IF NOT EXISTS session(id TEXT, since INTEGER);
`);
prepareRounds(db);
export const steps =
  Platform.OS === "ios"
    ? iosSteps(db, (from, to) => Pedometer.getStepCountAsync(from, to))
    : requireNativeModule<{
        start(id: string): boolean;
        count(id: string): number;
        stop(): void;
        remove(id: string): void;
      }>("RoundSteps");

export function point(p: Location.LocationObject): Mark {
  return {
    lat: p.coords.latitude,
    lng: p.coords.longitude,
    at: new Date(p.timestamp).toISOString(),
    accuracyMeters: p.coords.accuracy ?? Infinity,
    club: null,
  };
}
export function route(id: string) {
  return db.getAllSync<{
    segment: number;
    at: number;
    lat: number;
    lng: number;
    accuracy: number;
  }>("SELECT * FROM walk WHERE id=? ORDER BY at", id);
}
TaskManager.defineTask<{ locations: Location.LocationObject[] }>(
  task,
  async ({ data, error }) => {
    if (error || !data) return;
    const session = db.getFirstSync<{ id: string; since: number }>(
      "SELECT * FROM session",
    );
    if (!session) return;
    for (const location of data.locations) {
      const p = point(location);
      if (
        location.timestamp >= session.since &&
        gpsAccuracy(p.accuracyMeters) !== "Weak"
      ) {
        db.runSync(
          "INSERT OR IGNORE INTO walk VALUES(?,?,?,?,?,?)",
          session.id,
          session.since,
          location.timestamp,
          p.lat,
          p.lng,
          p.accuracyMeters,
        );
      }
    }
  },
);
// Signing out can unmount the round while Android prompts for permission.
let generation = 0;
export async function stop() {
  generation++;
  await stopSensors();
}

async function stopSensors() {
  const finalCount = steps.stop();
  db.runSync("DELETE FROM session");
  if (await Location.hasStartedLocationUpdatesAsync(task))
    await Location.stopLocationUpdatesAsync(task);
  await finalCount;
}
export async function record(id: string) {
  const request = ++generation;
  if (!(await Location.requestForegroundPermissionsAsync()).granted)
    throw Error("Allow precise location to record a walk.");
  if (Platform.OS === "android" && Number(Platform.Version) >= 33)
    await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
    );
  if (request !== generation) return false;
  const motion = await (async () => {
    if (Platform.OS === "ios" && !(await Pedometer.isAvailableAsync()))
      return false;
    return (await Pedometer.requestPermissionsAsync()).granted;
  })().catch(() => false);
  if (request !== generation) return false;
  await stopSensors();
  if (request !== generation) return false;
  db.runSync("INSERT INTO session VALUES(?,?)", id, Date.now());
  try {
    await Location.startLocationUpdatesAsync(task, {
      accuracy: Location.Accuracy.High,
      distanceInterval: 8,
      timeInterval: 10000,
      ...(Platform.OS === "ios"
        ? {
            showsBackgroundLocationIndicator: true,
            pausesUpdatesAutomatically: false,
            activityType: Location.ActivityType.Fitness,
          }
        : {
            foregroundService: {
              notificationTitle: "Jinwookie Golf",
              notificationBody: "Recording your walk. Open the app to stop.",
              killServiceOnDestroy: true,
            },
          }),
    });
    if (request !== generation) {
      await stopSensors();
      return false;
    }
    return motion && steps.start(id);
  } catch (e) {
    await stop();
    throw e;
  }
}
