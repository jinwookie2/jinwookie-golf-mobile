import test from "node:test";
import assert from "node:assert/strict";
import maps from "../src/maps/overpeck.json" with { type: "json" };
import {
  validMap,
  point,
  project,
  move,
  initial,
} from "../src/maps/geometry.ts";
import { fetchCatalog, readCatalog } from "../src/sync/catalog.ts";
import { yards } from "../src/shots.ts";

test("all 18 maps face the green and preserve tap locations at every zoom", () => {
  assert.equal(maps.length, 18);
  for (const [i, m] of maps.entries()) {
    assert.ok(validMap(m));
    assert.equal(m.number, i + 1);
    const center = { x: 125, y: 185 };
    for (const zoom of [1, 2, 6]) {
      const camera = move(initial, center, { x: 100, y: 200 }, zoom, 250, 370);
      const { xy, inverse } = project(m, 250, 370, camera);
      assert.ok(xy(m.path[0]).y > xy(m.green).y);
      for (const t of Object.values(m.tees)) {
        assert.ok(yards(point(t.point), inverse(xy(t.point))) < 0.01);
        if (zoom === 1) {
          const { x, y } = xy(t.point);
          assert.ok(x > 0 && x < 250 && y > 0 && y < 370);
        }
      }
    }
  }
});
test("pinching around an anchor keeps it fixed and clamps the camera", () => {
  const p = { x: 90, y: 180 };
  const c = move(initial, p, p, 20, 300, 370);
  assert.equal(c.zoom, 6);
  assert.deepEqual(move(c, p, p, 0.01, 300, 370), initial);
  const at = (cam) => project(maps[0], 300, 370, cam).inverse(p);
  assert.ok(yards(at(initial), at(c)) < 0.01);
});
test("offline catalog drops bad map entries without losing scorecards", async () => {
  const tee = {
    color: "white",
    pars: Array(18).fill(4),
    yards: Array(18).fill(350),
  };
  const result = await fetchCatalog(
    new AbortController().signal,
    async (url) => {
      assert.equal(new URL(url).searchParams.get("maps"), "1");
      return Response.json([
        {
          id: "overpeck",
          name: "Overpeck",
          tees: [tee],
          maps: [null, { ...maps[0], green: [1] }, ...maps],
        },
      ]);
    },
  );
  assert.deepEqual(readCatalog(JSON.stringify(result)).courses[0].maps, maps);
});

import red from "../src/maps/rockleigh.json" with {type:"json"};
test("Rockleigh maps cover only Red, with four estimated tees per hole",()=>{
 assert.deepEqual(red.map(m=>m.number), [1,2,3,4,5,6,7,8,9]);
 for (const m of red) {
   assert.ok(validMap(m));
   assert.equal(Object.keys(m.tees).length,4);
   assert.ok(Object.values(m.tees).every(t=>!t.verified));
   assert.deepEqual(m.path.at(-1),m.green);
 }
});
