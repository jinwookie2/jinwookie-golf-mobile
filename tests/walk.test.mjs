import { test } from "node:test";
import assert from "node:assert/strict";
import { sampleWalk, walkOptions } from "../src/walk.ts";
const fix = (timestamp, accuracy = 5) => ({
  timestamp,
  coords: { latitude: 40, longitude: -74, accuracy },
});
test("stationary fixes are saved at 15-second intervals across batches", () => {
  assert.deepEqual(walkOptions, { timeInterval: 15000, distanceInterval: 0 });
  const points = Array.from({ length: 61 }, (_, i) => fix(i * 1000));
  const first = sampleWalk(points.slice(0, 21), 0);
  const rest = sampleWalk(
    points.slice(15).reverse(),
    0,
    first.at(-1).timestamp,
  );
  assert.deepEqual(
    [...first, ...rest].map((p) => p.timestamp),
    [0, 15000, 30000, 45000, 60000],
  );
});
test("skip stale and weak fixes without consuming the next valid sample", () => {
  assert.deepEqual(
    sampleWalk(
      [
        fix(0),
        fix(1000, 21),
        fix(2000, null),
        fix(3000, 20),
        fix(17999),
        fix(18000),
      ],
      1000,
    ),
    [fix(3000, 20), fix(18000)],
  );
});
test("resuming begins a fresh segment and gaps don't invent points", () => {
  assert.deepEqual(sampleWalk([fix(4000), fix(5000), fix(80000)], 5000), [
    fix(5000),
    fix(80000),
  ]);
});
