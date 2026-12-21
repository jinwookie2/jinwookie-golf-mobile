import test from "node:test";
import assert from "node:assert/strict";
import { startRound, setMarks, setScore } from "../src/round.ts";
import { yards, cancelShot } from "../src/shots.ts";
import { gpsAccuracy } from "../src/accuracy.ts";
test("shared endpoint survives cancel and scores stay independent", () => {
  const tee = { lat: 40, lng: -74, club: { name: "DR" } },
    ball = { ...tee, lat: 40.002, club: { name: "7i" } };
  const round = setScore(setMarks(startRound("Test", {}), [tee, ball]), 4);
  const updated = setMarks(round, cancelShot(round.marks[1]));
  assert.equal(updated.marks[1][1].club, null);
  assert.equal(Math.round(yards(...updated.marks[1])), 243);
  assert.equal(updated.scores[1], 4);
  assert.equal(round.marks[1][1].club.name, "7i");
  assert.deepEqual(cancelShot([tee]), []);
});
test("GPS thresholds", () =>
  assert.deepEqual([4, 5, 10, 11, 20, 20.1, 35, Infinity].map(gpsAccuracy), [
    "Excellent",
    "Acceptable",
    "Acceptable",
    "Approximate",
    "Approximate",
    "Weak",
    "Weak",
    "Weak",
  ]));
import { walkYards } from "../src/shots.ts";
test("pausing does not connect unrelated walks", () => {
  const a = { lat: 40, lng: -74, segment: 1 },
    b = { ...a, lat: 40.002 },
    c = { ...a, lat: 41, segment: 2 };
  assert.equal(walkYards([a, b, c]), yards(a, b));
});
