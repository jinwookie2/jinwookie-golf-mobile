import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import {
  prepareRounds,
  activityIds,
  deleteActivity,
} from "../src/profiles.ts";

test("legacy activity links are scoped to the account and deletion clears walks", () => {
  const sql = new DatabaseSync(":memory:");
  const db = {
    execSync: (s) => sql.exec(s),
    getAllSync: (s, ...params) => sql.prepare(s).all(...params),
    runSync: (s, ...params) => sql.prepare(s).run(...params),
    withTransactionSync: (fn) => fn(),
  };
  sql.exec(`CREATE TABLE rounds(id TEXT PRIMARY KEY,body TEXT NOT NULL);
 INSERT INTO rounds VALUES('1','{"id":"1"}');
 CREATE TABLE walk(id TEXT);
 INSERT INTO walk VALUES('2');`);
  prepareRounds(db);
  prepareRounds(db);
  db.runSync("INSERT INTO round_links VALUES('alice','2','remote','{}')");
  assert.equal(activityIds(db, "alice").get("remote"), "2");
  assert.equal(activityIds(db, "bob").size, 0);
  deleteActivity(db, "alice", "2");
  assert.equal(activityIds(db, "alice").size, 0);
  assert.equal(db.getAllSync("SELECT * FROM walk").length, 0);
  sql.close();
});
