import { test } from "node:test";
import assert from "node:assert/strict";
import { fetchCatalog, readCatalog } from "../src/sync/catalog.ts";

const tee = {
  color: "white",
  pars: Array(18).fill(4),
  yards: Array(18).fill(350),
};
const courses = [{ id: "new-course", name: "New Course", tees: [tee] }];
const signal = new AbortController().signal;

test("one request supplies playable tees and round-trips through the offline cache", async () => {
  let requests = 0;
  const result = await fetchCatalog(signal, async (url, options) => {
    requests++;
    assert.equal(new URL(url).pathname, "/api/courses/catalog");
    assert.equal(options.signal, signal);
    return Response.json(courses);
  });
  assert.equal(requests, 1);
  assert.deepEqual(result.courses, courses);
  assert.deepEqual(readCatalog(JSON.stringify(result)), result);
});

test("cold starts and corrupt caches have no invented courses", () => {
  for (const value of [undefined, "{", "null", '{"at":5,"courses":[]}']) {
    assert.deepEqual(readCatalog(value), { at: 0, courses: [] });
  }
});

test("reject failed, empty, duplicate and incomplete responses before writing cache", async () => {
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
