import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readBag, saveBag, parseClub } from "../src/bag.ts";

test("bag order, IDs and empty bags persist separately per account", () => {
  const sql = new DatabaseSync(":memory:");
  const db = {
    execSync: (s) => sql.exec(s),
    getFirstSync: (s, ...p) => sql.prepare(s).get(...p),
    runSync: (s, ...p) => sql.prepare(s).run(...p),
  };
  const load = (owner) => readBag(db, owner, () => crypto.randomUUID());
  assert.throws(() => load(""), /Sign in/);
  assert.throws(() => saveBag(db, "", []), /Sign in/);
  const initial = load("a");
  assert.deepEqual(load("a"), initial);
  const other = load("b");
  const edited = parseClub(initial, initial[0].id, " Driver ", "250", "10.5");
  const next = [initial[2], edited];
  saveBag(db, "a", next);
  assert.deepEqual(load("a"), next);
  saveBag(db, "a", []);
  assert.deepEqual(load("a"), []);
  assert.deepEqual(load("b"), other);
  sql.close();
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

import { baseline, remember, reconcile } from "../src/bag.ts";
import { bagRequest } from "../src/bagSync.ts";
test("first sync, offline changes, conflict, lost acknowledgement and per-owner baselines", () => {
  const sql = new DatabaseSync(":memory:");
  const db = {
    execSync: (s) => sql.exec(s),
    getFirstSync: (s, ...p) => sql.prepare(s).get(...p),
    runSync: (s, ...p) => sql.prepare(s).run(...p),
  };
  const starter = readBag(db, "a", () => crypto.randomUUID());
  const phone = [starter[0]],
    web = [starter[1]];
  assert.equal(reconcile(starter, undefined, []), "download");
  assert.equal(reconcile(phone, undefined, null), "upload");
  assert.equal(reconcile(phone, undefined, web), "conflict");
  remember(db, "a", starter);
  assert.equal(baseline(db, "b"), undefined);
  assert.equal(reconcile(phone, baseline(db, "a"), starter), "upload");
  assert.equal(reconcile(starter, baseline(db, "a"), web), "download");
  assert.equal(reconcile(phone, starter, web), "conflict");
  assert.equal(reconcile(phone, starter, phone), "matched");
  assert.equal(reconcile([], starter, starter), "upload");
  assert.equal(reconcile(phone, web, web), "upload");
  sql.close();
});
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
