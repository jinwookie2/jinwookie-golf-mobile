import { test } from "node:test";
import assert from "node:assert/strict";
import { fetchCatalog } from "../src/sync/catalog.ts";

const tee = {
  color: "white",
  pars: Array(18).fill(4),
  yards: Array(18).fill(350),
};
const courses = [{ id: "new-course", name: "New Course", tees: [tee] }];
const signal = new AbortController().signal;

test("each new round requests fresh playable tees", async () => {
  let requests = 0;
  const request = async (url, options) => {
    requests++;
    assert.equal(new URL(url).pathname, "/api/courses/catalog");
    assert.equal(options.signal, signal);
    assert.equal(options.cache, "no-store");
    assert.equal(options.headers["Cache-Control"], "no-cache, no-store");
    return Response.json(requests === 1 ? courses : updated);
  };
  const updated = [{ ...courses[0], name: "Renamed Course" }];
  assert.deepEqual(await fetchCatalog(signal, request), courses);
  assert.deepEqual(await fetchCatalog(signal, request), updated);
  assert.equal(requests, 2);
});

test("reject failed, empty, duplicate and incomplete responses", async () => {
  for (const value of [
    [],
    [...courses, ...courses],
    [{ ...courses[0], tees: [] }],
    [...courses, { id: "bad", name: "Bad", tees: [{ ...tee, yards: [1] }] }],
  ]) {
    await assert.rejects(
      fetchCatalog(signal, async () => Response.json(value)),
      /Incomplete/,
    );
  }
  await assert.rejects(
    fetchCatalog(signal, async () => new Response(null, { status: 503 })),
    /unavailable/,
  );
});
