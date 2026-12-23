import { gpsAccuracy } from "./accuracy.ts";

export const intervalMs = 15_000;
export const walkOptions = { timeInterval: intervalMs, distanceInterval: 0 };

// Core Location ignores timeInterval. Use fix timestamps, including when the
// OS delivers multiple updates together or restarts the background task.
export function sampleWalk<
  T extends { timestamp: number; coords: { accuracy: number | null } },
>(fixes: readonly T[], since: number, last?: number) {
  const accepted: T[] = [];
  let next = last === undefined ? since : last + intervalMs;
  for (const fix of [...fixes].sort((a, b) => a.timestamp - b.timestamp)) {
    if (
      !Number.isFinite(fix.timestamp) ||
      fix.timestamp < next ||
      gpsAccuracy(fix.coords.accuracy ?? Infinity) === "Weak"
    )
      continue;
    accepted.push(fix);
    next = fix.timestamp + intervalMs;
  }
  return accepted;
}
