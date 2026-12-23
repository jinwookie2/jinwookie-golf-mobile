import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { iosSteps } from "../src/iosSteps.ts";

test("Core Motion intervals include locked time once and exclude pauses", async () => {
  const sql = new DatabaseSync(":memory:");
  const db = {
    execSync: (s) => sql.exec(s),
    getFirstSync: (s, ...p) => sql.prepare(s).get(...p),
    runSync: (s, ...p) => sql.prepare(s).run(...p),
  };
  let time = 0;
  const create = () =>
    iosSteps(
      db,
      async (start, end) => ({ steps: (end - start) / 1000 }),
      () => time,
    );
  const counter = create();
  counter.start("round");
  time = 5000;
  assert.equal(await counter.count("round"), 5);
  time = 65000;
  await counter.stop();
  assert.equal(await create().count("round"), 65);
  time = 90000;
  counter.start("round");
  time = 94000;
  await counter.stop();
  assert.equal(await counter.count("round"), 69);
  assert.equal(await counter.count("other"), 0);
  counter.remove("round");
  assert.equal(await counter.count("round"), 0);
  sql.close();
});
