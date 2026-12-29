import test from "node:test";
import assert from "node:assert/strict";
import { parseClub, starterBag } from "../src/bag.ts";

test("starter clubs have distinct IDs", () => {
  const clubs = starterBag(() => crypto.randomUUID());
  assert.equal(clubs[0].name, "DR");
  assert.equal(new Set(clubs.map(c => c.id)).size, clubs.length);
});

test("club validation follows web bag limits", () => {
  const club = parseClub([], "1", " 5W ", "", "");
  assert.deepEqual(club, { id: "1", name: "5W", carry: null, loft: null });
  assert.equal(parseClub([club], "1", "5W", "600", "0").loft, 0);
  assert.equal(parseClub([], "2", "DR", "220", "10,5").loft, 10.5);
  for (const args of [
    [" 5w ", "", ""],
    [" ", "", ""],
    ["DR", "601", ""],
    ["DR", "1.2", ""],
    ["DR", "", "91"],
    ["DR", "", "abc"],
  ])
    assert.throws(() => parseClub([club], "2", ...args));
});

import { bagRequest } from "../src/bagSync.ts";
test("authenticated writes include snapshot and fail closed on network or server errors", async (t) => {
  const options = [];
  const signal = new AbortController().signal;
  const call = () =>
    bagRequest("user_a", async () => "fixture", signal, {
      clubs: [],
      expected: null,
    });
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    options.push(opts);
    if (options.length === 1) throw Error("offline");
    if (options.length === 2) return new Response(null, { status: 409 });
    return Response.json({ clubs: [] });
  });
  await assert.rejects(call, /offline/);
  await assert.rejects(call, /unavailable/);
  assert.deepEqual(await call(), []);
  assert.equal(options[0].headers.Authorization, "Bearer fixture");
  assert.equal(options[0].headers["X-Golf-Account"], "user_a");
  assert.deepEqual(JSON.parse(options[0].body), { clubs: [], expected: null });
  await assert.rejects(() => bagRequest("a", async () => null, signal));
  assert.equal(options.length, 3);
});
