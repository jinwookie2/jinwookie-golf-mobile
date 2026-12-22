import test from "node:test";
import assert from "node:assert/strict";
import {
  startRound,
  setScore,
  setDetails,
  summary,
  setMarks,
} from "../src/round.ts";
const tee = { color: "white", pars: [4, 3, 5], yards: [380, 140, 510] };
test("partial scorecards use scored pars and distinguish zero from untracked", () => {
  const legacy = setScore(startRound("Test", tee), 5);
  assert.equal(summary(legacy).delta, "+1");
  assert.equal(summary(legacy).stat("putts").total, null);
  const first = setDetails(legacy, {
    putts: 2,
    chips: 0,
    drive: "hit",
    green: "short",
  });
  const second = setDetails(setScore({ ...first, hole: 2 }, 2), {
    drive: "left",
    green: "hit",
    putts: 1,
  });
  const s = summary(JSON.parse(JSON.stringify(second)));
  assert.equal(s.delta, "E");
  assert.equal(s.strokes, 7);
  assert.equal(s.played, 2);
  assert.equal(s.drive, "1/1 · 100%");
  assert.equal(s.green, "1/2 · 50%");
  assert.deepEqual(s.stat("chips"), { total: 0, tracked: 1 });
  assert.deepEqual(s.stat("putts"), { total: 3, tracked: 2 });
  assert.equal(summary(second, [2, 3]).delta, "-1");
  assert.equal(summary(second, [3]).delta, "—");
  assert.equal(second.details[2].drive, undefined);
});
test("protect tee stroke, recorded shots and finished scores", () => {
  const r = setDetails(
    setScore(setMarks(startRound("Test", tee), [{ club: null }]), 4),
    { putts: 1, greensideBunkerShots: 1, penalties: 1 },
  );
  assert.equal(setScore(r, 3), r);
  assert.equal(setDetails(r, { chips: 1 }), r);
  assert.equal(setDetails(r, { putts: -1 }), r);
  const cleared = setScore(r, 0);
  assert.deepEqual(cleared.scores, {});
  assert.deepEqual(cleared.details, {});
  assert.deepEqual(cleared.marks, r.marks);
  const done = { ...r, finished: true };
  assert.equal(setScore(done, 0), done);
  assert.equal(setDetails(done, { chips: 0 }), done);
});
