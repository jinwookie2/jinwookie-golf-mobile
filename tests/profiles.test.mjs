import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import {
  prepareRounds,
  setStepTracking,
  readRounds,
  saveRound,
  deleteRound,
} from "../src/profiles.ts";

test("upgrade preserves guest rounds and isolates accounts, including route deletion", () => {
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
  saveRound(db, "alice", { id: "2" });
  db.runSync("INSERT INTO round_steps(id) VALUES(?)", "2");
  assert.equal(db.getAllSync("SELECT steps FROM round_steps")[0].steps, 0);
  db.runSync("UPDATE round_steps SET steps=42 WHERE id='2'");
  for (const enabled of [false, true]) {
    setStepTracking(db, "2", enabled);
    prepareRounds(db);
    const row = db.getAllSync("SELECT * FROM round_steps")[0];
    assert.equal(row.steps, 42);
    assert.equal(row.enabled, Number(enabled));
  }
  saveRound(db, "bob", { id: "3" });
  assert.throws(() => readRounds(db, ""), /Sign in/);
  assert.throws(() => saveRound(db, "", { id: "4" }), /Sign in/);
  assert.throws(() => deleteRound(db, "", "1"), /Sign in/);
  assert.equal(db.getAllSync("SELECT id FROM rounds WHERE owner=''")[0].id, "1");
  assert.deepEqual(readRounds(db, "alice"), [{ id: "2" }]);
  assert.deepEqual(readRounds(db, "bob"), [{ id: "3" }]);
  assert.throws(() => saveRound(db, "bob", { id: "2" }));
  assert.throws(() => deleteRound(db, "bob", "2"));
  assert.equal(db.getAllSync("SELECT * FROM walk").length, 1);
  deleteRound(db, "alice", "2");
  assert.equal(db.getAllSync("SELECT * FROM round_steps").length, 0);
  assert.equal(db.getAllSync("SELECT * FROM walk").length, 0);
  sql.close();
});
