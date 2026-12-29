import { test } from "node:test";
import assert from "node:assert/strict";
import { client, Stale } from "../src/sync/client.ts";
import { decode, encode } from "../src/sync/snapshot.ts";

import { history, saveEntry } from "../src/sync/rounds.ts";

const tee = { color: "white", pars: [5, 3], yards: [510, 155] };
const course = { id: "overpeck", name: "Overpeck Golf Course", tees: [tee] };
const mark = {
  lat: 40,
  lng: -74,
  at: "2026-06-01T12:00:00.000Z",
  accuracyMeters: 4,
  club: { id: crypto.randomUUID(), name: "5W" },
};
const source = {
  id: String(Date.now()),
  course: course.name,
  tee,
  finished: false,
  hole: 1,
  marks: { 1: [mark] },
  scores: { 2: 4 },
  details: { 2: { green: "short", chips: 0, putts: 2 } },
};
const data = encode(source);
const fixture = {
  id: "01900000-1234-7234-b765-123456789abc",
  course: course.name,
  tee,
  data,
  version: "v1",
};
test("web score and shot mapping preserves miss, zero, real ID, tee and date with no device fields", () => {
  const fromWeb = decode({
    ...fixture,
    course: "Other Course",
    data: { ...data, courseId: "other", playedOn: "2026-01-02" },
  });
  assert.equal(fromWeb.hole, 1);
  assert.equal(fromWeb.details[2].chips, 0);
  assert.equal(fromWeb.details[2].green, "short");
  const snapshot = encode({ ...fromWeb, walk: [{ lat: 10 }] });
  assert.deepEqual(snapshot, {
    ...data,
    courseId: "other",
    playedOn: "2026-01-02",
  });
  assert.equal(
    encode({ ...source, details: { 2: { green: "miss" } } }).scores[0].score
      .gir,
    false,
  );
  assert.equal(
    encode({ ...source, details: { 2: { green: "hit" } } }).scores[0].score.gir,
    true,
  );
});

test("authenticated pagination and guarded writes", async (t) => {
  const rows = [];
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    rows.push({ url, opts });
    if (opts.method === "PUT") return new Response(null, { status: 409 });
    if (opts.method === "DELETE") return new Response(null, { status: 204 });
    const next = url.includes("?before=");
    return Response.json({
      rounds: [{ id: next ? "b" : "c", version: "v" }],
      before: next ? null : "c",
    });
  });
  const api = client(
    "alice",
    async () => "fixture",
    new AbortController().signal,
  );
  assert.equal((await api.index()).length, 2);
  assert.equal(new URL(rows[0].url).search, "");
  assert.equal(new URL(rows[1].url).search, "?before=c");
  await assert.rejects(api.put("c", "v", data), Stale);
  await api.remove("c", "v");
  assert.equal(rows[3].opts.headers["If-Match"], '"v"');
  assert.equal(JSON.parse(rows[2].opts.body).expected, "v");
  for (const { opts } of rows) {
    assert.equal(opts.headers.Authorization, "Bearer fixture");
    assert.equal(opts.headers["X-Golf-Account"], "alice");
  }
});
test("pre-ID rounds sync without a catalog and newer IDs take precedence", () => {
  assert.equal(encode(source).courseId, "overpeck");
  assert.equal(
    encode({ ...source, course: "Rockleigh Golf Course (Red/White)" }).courseId,
    "rockleigh-red-white",
  );
  assert.equal(
    encode({ ...source, courseId: "new-layout" }).courseId,
    "new-layout",
  );
  assert.throws(
    () => encode({ ...source, course: "Unknown" }),
    /Unknown course/,
  );
});

test("shared round details retain only the round fields", async (t) => {
  const api = client("alice", async () => "fixture", new AbortController().signal);
  t.mock.method(globalThis, "fetch", async (url) => {
    assert.equal(new URL(url).search, "");
    assert.equal(new URL(url).pathname, "/api/rounds/" + fixture.id);
    return Response.json({...fixture, summary:{strokes:4}, scoreVersion:"v"});
  });
  assert.deepEqual(await api.load(fixture.id), fixture);
});

test("history requires the server and keeps the activity ID for older rounds", async () => {
  const ids = new Map([[fixture.id, "phone-id"]]);
  const api = {
    index: async () => [fixture],
    load: async () => fixture,
  };
  const entries = await history(api, [], ids);
  assert.equal(entries[0].round.id, "phone-id");
  assert.equal(entries[0].remote, fixture.id);
  api.index = async () => { throw Error("disconnected"); };
  await assert.rejects(history(api, entries, ids), /disconnected/);
});

test("failed edits leave the last confirmed score intact and never replay", async () => {
  const old = { remote: fixture.id, version: "v1", round: decode(fixture) };
  const changed = { ...old.round, scores: { 2: 5 } };
  let calls = 0;
  const api = {
    async put(id, expected, payload) {
      calls++;
      assert.equal(id, fixture.id);
      assert.equal(expected, "v1");
      assert.equal(payload.scores[0].score.strokes, 5);
      throw Error("unavailable");
    },
    index: async () => [fixture],
  };
  await assert.rejects(saveEntry(api, changed, old), /unavailable/);
  const [confirmed] = await history(api, [old], new Map());
  assert.equal(confirmed.round.scores[2], 4);
  assert.equal(calls, 1);
});

test("new rounds use the server response and require a successful create", async () => {
  const next = { ...source, id: fixture.id, playedOn: data.playedOn };
  const api = { put: async (id, expected) => {
    assert.equal(id, fixture.id);
    assert.equal(expected, null);
    return fixture;
  }};
  const saved = await saveEntry(api, next);
  assert.equal(saved.version, fixture.version);
  api.put = async () => { throw Error("disconnected"); };
  await assert.rejects(saveEntry(api, next), /disconnected/);
});
