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
