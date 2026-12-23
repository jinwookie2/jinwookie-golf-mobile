import test from "node:test";
import assert from "node:assert/strict";
import {
  estimate,
  walkMark,
  recover,
  removeShot,
  splitShot,
  yards,
} from "../src/shots.ts";
const club = { name: "DR", id: "1" },
  iron = { name: "7i", id: "2" };
const point = (at, segment = 1) => ({
  lat: 40 + at / 1000000,
  lng: -74,
  accuracy: 6,
  at,
  segment,
});
const original = [{ ...walkMark(point(1000)), club }, walkMark(point(3000))];
test("line and trail insertion preserve shared endpoints and label estimates", () => {
  for (const mid of [estimate(...original, 50), walkMark(point(2000))]) {
    const next = splitShot(original, 0, mid, iron);
    assert.equal(next[0], original[0]);
    assert.equal(next[2], original[1]);
    assert.equal(next[1].estimated, true);
    assert.equal(next[1].club, iron);
    assert.equal(Math.round(yards(next[0], next[1])), 122);
  }
  assert.throws(() => splitShot(original, 0, original[1], iron));
  assert.equal(original.length, 2);
});
test("recover into a gap without crossing a pause or replacing another shot", () => {
  const next = recover(original, point(4000), point(5000), iron);
  assert.deepEqual(removeShot(next, 2), original);
  assert.throws(() => recover(original, point(2000), point(4000), iron));
  assert.throws(() => recover(original, point(4000), point(6000, 2), iron));
  assert.throws(() => recover(original, point(5000), point(4000), iron));
  assert.deepEqual(recover([], point(1000), point(3000), club), original);
});
test("deleting a middle shot keeps the earlier landing and later start", () => {
  const shots = [
    original[0],
    { ...walkMark(point(1500)), club: iron },
    { ...walkMark(point(2200)), club: iron },
    original[1],
  ];
  const next = removeShot(shots, 1);
  assert.equal(next[1].club, null);
  assert.equal(next[1].at, shots[1].at);
  assert.deepEqual(next.slice(2), shots.slice(2));
  assert.deepEqual(removeShot(shots, 0), shots.slice(1));
  assert.equal(removeShot(shots, 2).at(-1).club, null);
});
