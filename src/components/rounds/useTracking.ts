import { useCallback, useRef, useState } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "expo-router";
import * as Location from "expo-location";
import { Pedometer } from "expo-sensors";
import { db, point, roundSteps } from "../../activity";
import { setStepTracking } from "../../profiles";
import type { Round } from "../../round";
import type { Mark } from "../../shots";

export function useTracking(round?: Round) {
  const id = round?.id;
  const finished = round?.finished;
  const [gps, setGps] = useState(true);
  const [reading, setReading] = useState<Mark>();
  const [steps, setSteps] = useState<number>();
  const [stepError, setStepError] = useState(false);

  const [enabled, setEnabled] = useState(false);
  const locationReady = useRef(Promise.resolve());

  function toggleSteps(value: boolean) {
    if (!id || finished) return;
    setStepTracking(db, id, value);
    setEnabled(value);
    setSteps(roundSteps(id));
    setStepError(false);
  }

  useFocusEffect(useCallback(() => {
    if (!id) return;
    setSteps(roundSteps(id));
    setEnabled(!!db.getFirstSync<{ enabled: number }>(
      "SELECT enabled FROM round_steps WHERE id=?", id,
    )?.enabled);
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

    locationReady.current = locate(true);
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

  useFocusEffect(useCallback(() => {
    if (!id || finished || !enabled) return;
    const initial = roundSteps(id);
    if (initial === undefined) return;
    setStepError(false);
    let done = false;
    let counter: ReturnType<typeof Pedometer.watchStepCount> | undefined;

    async function countSteps(base: number) {
      try {
        const available = await Pedometer.isAvailableAsync();
        if (done) return;
        if (!available || !(await Pedometer.requestPermissionsAsync()).granted) {
          if (!done) setStepError(true);
          return;
        }
        if (done) return;
        counter = Pedometer.watchStepCount(({ steps }) => {
          if (done) return;
          // Each subscription reports a cumulative count since it started.
          const total = base + steps;
          db.runSync("UPDATE round_steps SET steps=? WHERE id=? AND enabled=1", total, id!);
          setSteps(total);
        });
      } catch {
        if (!done) setStepError(true);
      }
    }

    // Wait for the location prompt before requesting motion permission.
    void locationReady.current.then(() => {
      if (!done) void countSteps(initial);
    });
    return () => {
      done = true;
      counter?.remove();
    };
  }, [id, finished, enabled]));

  return { gps, reading, steps, stepError, enabled, toggleSteps };
}
