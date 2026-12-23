import { useEffect, useState } from "react";
import { db } from "../activity";
import bundled from "../courses.json";
import type { Course } from "./snapshot";
const root = "https://jinwookie-golf-api.vercel.app/api/courses";

function cached() {
  const row = db.getFirstSync<{ value: string }>(
    "SELECT value FROM preferences WHERE key='courses'",
  );
  return row
    ? (JSON.parse(row.value) as { at: number; courses: Course[] })
    : { at: 0, courses: bundled };
}

export function useCourses() {
  const [catalog, update] = useState(cached);
  useEffect(() => {
    if (Date.now() - catalog.at < 86400000) return;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    async function get(path: string) {
      const response = await fetch(root + path, { signal: controller.signal });
      if (!response.ok) throw Error("Catalog unavailable");
      return response.json();
    }
    async function refresh() {
      const rows: { id: string; name: string }[] = await get("");
      if (!rows.length) return;
      const courses = await Promise.all(
        rows.map(async ({ id, name }) => {
          const { tees }: Course = await get(
            "/" + encodeURIComponent(id) + "/scorecard",
          );
          if (
            !tees.length ||
            tees.some((t) => !t.pars.length || t.yards.length !== t.pars.length)
          )
            throw Error("Incomplete tee data");
          return { id, name, tees };
        }),
      );
      if (controller.signal.aborted) return;
      const next = { at: Date.now(), courses };
      db.runSync(
        "INSERT OR REPLACE INTO preferences(key,value) VALUES('courses',?)",
        JSON.stringify(next),
      );
      update(next);
    }
    // Always keep the last complete catalog available for offline play.
    void refresh()
      .catch(() => {})
      .finally(() => clearTimeout(timer));
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [catalog.at]);
  return catalog.courses;
}
