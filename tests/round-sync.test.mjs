import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import {
  prepareRounds,
  readRounds,
  saveRound,
  deleteRound,
} from "../src/profiles.ts";
import { pendingIds, resolve, syncRounds } from "../src/sync/rounds.ts";
import { client, Stale } from "../src/sync/client.ts";
import { decode, encode } from "../src/sync/snapshot.ts";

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
function setup() {
  const sql = new DatabaseSync(":memory:");
  const db = {
    execSync: (s) => sql.exec(s),
    getAllSync: (s, ...p) => sql.prepare(s).all(...p),
    getFirstSync: (s, ...p) => sql.prepare(s).get(...p),
    runSync: (s, ...p) => sql.prepare(s).run(...p),
    withTransactionSync: (fn) => fn(),
  };
  db.execSync("CREATE TABLE walk(id TEXT)");
  prepareRounds(db);
  const storage = new Map();
  let count = 0;
  const api = {
    async index() {
      return Array.from(storage.values());
    },
    async load(id) {
      return storage.get(id) ?? null;
    },
    async put(id, expected, data) {
      assert.match(
        id,
        /^[a-f\d]{8}-[a-f\d]{4}-7[a-f\d]{3}-[a-f\d]{4}-[a-f\d]{12}$/,
      );
      if (expected !== (storage.get(id)?.version ?? null)) throw new Stale();
      const next = { ...fixture, id, data, version: "new" + ++count };
      storage.set(id, next);
      return next;
    },
    async remove(id, version) {
      if (storage.get(id)?.version !== version) throw new Stale();
      storage.delete(id);
    },
  };
  const controller = new AbortController();
  const run = (target) =>
    syncRounds(
      {
        db,
        api,
        owner: "alice",
        signal: controller.signal,
        uuid: () => crypto.randomUUID(),
        changed: () => {},
      },
      target,
    );
  const list = () => readRounds(db, "alice");
  return { db, storage, run, api, controller, list };
}

test("web score and shot mapping preserves miss, zero, real ID, tee and date with no device fields", () => {
  const fromWeb = decode({
    ...fixture,
    course: "Other Course",
    data: { ...data, courseId: "other", playedOn: "2026-01-02" },
  });
  assert.equal(fromWeb.hole, 1);
  assert.equal(fromWeb.details[2].chips, 0);
  assert.equal(fromWeb.details[2].green, "short");
  const snapshot = encode({ ...fromWeb, walk: [{ lat: 10 }], steps: 100 });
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

test("lost create response plus additional offline edits don't duplicate a round", async () => {
  const { db, api, storage, run, list } = setup();
  saveRound(db, "alice", source);
  saveRound(db, "bob", { ...source, id: "444" });
  const original = api.put;
  api.put = async (...args) => {
    await original(...args);
    throw Error("dropped");
  };
  assert((await run()).offline);
  assert.equal(storage.size, 1);
  saveRound(db, "alice", {
    ...source,
    hole: 2,
    scores: {},
    marks: {},
    finished: true,
  });
  api.put = original;
  const result = await run();
  assert.equal(result.offline, false);
  assert.equal(result.conflicts.length, 0);
  assert.equal(storage.size, 1);
  const remote = [...storage.values()][0];
  assert.deepEqual(remote.data.tracks, []);
  assert.deepEqual(remote.data.scores, []);
  assert.equal(remote.data.finished, true);
  assert.equal(list()[0].id, source.id);
  assert.equal(list()[0].hole, 2);
  let reads = 0;
  api.load = async () => {
    reads++;
    throw Error("unnecessary request");
  };
  await run();
  assert.equal(reads, 0);
});
test("existing web rounds download and resume without touching local walks or account isolation", async () => {
  const { storage, db, run, list } = setup();
  storage.set(fixture.id, fixture);
  await run();
  const r = list()[0];
  assert.equal(r.id, fixture.id);
  assert.equal(readRounds(db, "bob").length, 0);
  db.runSync("INSERT INTO walk VALUES(?)", r.id);
  saveRound(db, "alice", { ...r, hole: 2 });
  storage.set(r.id, {
    ...fixture,
    version: "v2",
    data: { ...data, scores: [] },
  });
  await run();
  assert.deepEqual(list()[0].scores, {});
  assert.equal(list()[0].hole, 2);
  assert.equal(db.getAllSync("SELECT id FROM walk").length, 1);
  deleteRound(db, "alice", r.id);
  await run();
  assert.equal(storage.size, 0);
  assert.equal(list().length, 0);
});
test("conflicts require a choice and a removed cloud round is never silently recreated", async () => {
  const { storage, db, run, list } = setup();
  storage.set(fixture.id, fixture);
  await run();
  saveRound(db, "alice", { ...list()[0], scores: { 2: 6 } });
  storage.set(fixture.id, {
    ...fixture,
    version: "web",
    data: { ...data, tracks: [] },
  });
  const { conflicts } = await run();
  assert.equal(conflicts.length, 1);
  assert.equal(list()[0].scores[2], 6);
  assert.equal(storage.get(fixture.id).data.scores[0].score.strokes, 4);
  resolve(db, "alice", conflicts[0], true);
  await run();
  assert.equal(storage.get(fixture.id).data.scores[0].score.strokes, 6);
  storage.delete(fixture.id);
  assert.equal((await run()).conflicts[0].cloud, null);
  assert.equal(storage.size, 0);
});
test("in-flight edits survive a stale save and a server update blocks an older delete", async () => {
  const { storage, db, run, list, api } = setup();
  const original = api.put;
  saveRound(db, "alice", source);
  api.put = async (...args) => {
    const saved = await original(...args);
    saveRound(db, "alice", { ...source, scores: { 2: 6 } });
    return saved;
  };
  await run();
  api.put = original;
  assert.equal(list()[0].scores[2], 6);
  await run();
  const remote = [...storage.values()][0];
  assert.equal(remote.data.scores[0].score.strokes, 6);
  deleteRound(db, "alice", source.id);
  storage.set(remote.id, {
    ...remote,
    data: { ...data, scores: [] },
    version: "changed",
  });
  assert.equal((await run()).restored, true);
  assert.deepEqual(list()[0].scores, {});
});
test("signing out discards in-flight downloads", async () => {
  const { controller, run, list, api, storage } = setup();
  storage.set(fixture.id, fixture);
  api.load = async () => {
    controller.abort();
    return fixture;
  };
  await run();
  assert.equal(list().length, 0);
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
test("legacy club names become stable UUIDs before the first upload", async () => {
  const { db, run, list } = setup();
  const legacy = { ...mark, club: { name: "DR", id: "DR" } };
  saveRound(db, "alice", { ...source, marks: { 1: [legacy, legacy] } });
  await run();
  const [a, b] = list()[0].marks[1];
  assert.equal(a.club.id, b.club.id);
  assert.equal(a.club.name, "DR");
  assert.equal(a.club.id.length, 36);
  await run();
  assert.equal(list()[0].marks[1][0].club.id, a.club.id);
});
test("legacy rounds retain the original playing date after a timezone change", async () => {
  const original = process.env.TZ;
  try {
    process.env.TZ = "America/New_York";
    const { db, run, list } = setup();
    saveRound(db, "alice", {
      ...source,
      id: String(Date.parse("2026-06-02T01:00:00Z")),
    });
    await run();
    process.env.TZ = "Asia/Tokyo";
    assert.equal(encode(list()[0]).playedOn, "2026-06-01");
  } finally {
    if (original === undefined) delete process.env.TZ;
    else process.env.TZ = original;
  }
});

import { scheduler } from "../src/sync/scheduler.ts";

test("direct edits send one conditional write without reading history or other rounds", async () => {
  const { db, api, run, storage } = setup();
  const calls = [];
  for (const method of ["index", "load", "put", "remove"]) {
    const original = api[method];
    api[method] = (...args) => {
      calls.push(method);
      return original(...args);
    };
  }
  saveRound(db, "alice", { ...source, id: "1000" });
  saveRound(db, "alice", source);
  const first = run(source.id);
  assert.deepEqual(calls, ["put"]);
  await first;
  saveRound(db, "alice", { ...source, scores: { 2: 5 } });
  await run(source.id);
  await run(source.id);
  assert.equal(storage.size, 1);
  assert.deepEqual(calls, ["put", "put"]);
  deleteRound(db, "alice", source.id);
  assert.deepEqual(pendingIds(db, "alice"), [source.id]);
  await run(source.id);
  assert.deepEqual(calls, ["put", "put", "remove"]);
  assert.deepEqual(pendingIds(db, "alice"), []);
});

test("unacknowledged writes resume by ID before the history index", async () => {
  const { db, api, run, storage } = setup();
  const put = api.put;
  api.put = async (...args) => {
    await put(...args);
    throw Error("lost reply");
  };
  saveRound(db, "alice", source);
  assert.ok((await run(source.id)).offline);
  assert.deepEqual(pendingIds(db, "alice"), [source.id]);
  assert.deepEqual(pendingIds(db, "bob"), []);
  api.put = put;
  api.index = assert.fail;
  saveRound(db, "alice", { ...source, finished: true });
  await run(pendingIds(db, "alice")[0]);
  assert.equal(storage.size, 1);
  assert.equal([...storage.values()][0].data.finished, true);
  assert.deepEqual(pendingIds(db, "alice"), []);
});

test("foreground history never blocks edits and rapid taps coalesce in flight", async () => {
  const calls = [];
  const done = { offline: false, conflicts: [], restored: false };
  let finish;
  const worker = scheduler(
    (signal, id) => {
      calls.push({ signal, id });
      if (!id) return new Promise(() => {});
      if (calls.length === 2)
        return new Promise((resolve) => {
          finish = resolve;
        });
      return Promise.resolve(done);
    },
    () => {},
    () => [],
  );
  worker.refresh();
  worker.edit("a");
  assert.ok(calls[0].signal.aborted);
  worker.edit("a");
  worker.edit("a");
  assert.deepEqual(
    calls.map((c) => c.id),
    [undefined, "a"],
  );
  finish(done);
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(
    calls.map((c) => c.id),
    [undefined, "a", "a"],
  );
  worker.stop();
});

test("timer retries only failed rounds and stops after acknowledgement", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const calls = [];
  const worker = scheduler(
    async (signal, id) => {
      calls.push(id);
      return { offline: calls.length === 1, conflicts: [], restored: false };
    },
    () => {},
    () => [],
  );
  const flush = () => new Promise((resolve) => setImmediate(resolve));
  worker.edit("failed");
  await flush();
  worker.edit("saved");
  await flush();
  t.mock.timers.tick(30000);
  await flush();
  t.mock.timers.tick(60000);
  await flush();
  assert.deepEqual(calls, ["failed", "saved", "failed"]);
  worker.stop();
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

test("shared round details retain only the offline snapshot", async (t) => {
  const api = client("alice", async () => "fixture", new AbortController().signal);
  t.mock.method(globalThis, "fetch", async (url) => {
    assert.equal(new URL(url).search, "");
    assert.equal(new URL(url).pathname, "/api/rounds/" + fixture.id);
    return Response.json({...fixture, summary:{strokes:4}, scoreVersion:"v"});
  });
  assert.deepEqual(await api.load(fixture.id), fixture);
});
