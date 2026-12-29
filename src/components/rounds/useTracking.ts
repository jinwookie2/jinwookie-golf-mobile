import { useCallback, useState } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "expo-router";
import * as Location from "expo-location";
import { point } from "../../activity";
import type { Round } from "../../round";
import type { Mark } from "../../shots";

export function useTracking(round?: Round) {
  const id = round?.id;
  const finished = round?.finished;
  const [gps, setGps] = useState(true);
  const [reading, setReading] = useState<Mark>();
  useFocusEffect(useCallback(() => {
    if (!id) return;
    setGps(true);
    if (finished) return;

    let done = false;
    let locating = false;
    let watch: Location.LocationSubscription | undefined;
    async function locate(request: boolean) {
      if (locating || watch || done) return;
      locating = true;
      try {
        const permission = request
          ? await Location.requestForegroundPermissionsAsync()
          : await Location.getForegroundPermissionsAsync();
        if (done) return;
        setGps(permission.granted);
        if (!permission.granted) return;
        watch = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.High, timeInterval: 1500, distanceInterval: 0 },
          (position) => {
            if (!done) {
              setGps(true);
              setReading(point(position));
            }
          },
          () => {
            if (!done) setGps(false);
          },
        );
        if (done) watch.remove();
      } catch {
        if (!done) setGps(false);
      } finally {
        locating = false;
      }
    }

    void locate(true);
    const state = AppState.addEventListener("change", (next) => {
      if (next === "active") void locate(false);
    });
    return () => {
      done = true;
      state.remove();
      watch?.remove();
      setReading(undefined);
    };
  }, [id, finished]));

  return { gps, reading };
}
