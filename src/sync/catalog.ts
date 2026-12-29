import { catalogPath } from "../golf.ts";
import type { Course } from "./snapshot";

const endpoint = "https://jinwookie-golf-api.vercel.app" + catalogPath;

function validHoles(values: unknown) {
  return (
    Array.isArray(values) &&
    values.length === 18 &&
    values.every((n) => Number.isInteger(n) && n > 0)
  );
}

function validCourses(value: unknown): value is Course[] {
  if (!Array.isArray(value) || !value.length) return false;
  const ids = new Set<string>();
  for (const course of value) {
    if (
      typeof course?.id !== "string" ||
      !course.id.trim() ||
      ids.has(course.id) ||
      typeof course.name !== "string" ||
      !course.name.trim() ||
      !Array.isArray(course.tees) ||
      !course.tees.length
    )
      return false;
    ids.add(course.id);
    const colors = new Set<string>();
    for (const tee of course.tees) {
      if (
        typeof tee?.color !== "string" ||
        !tee.color.trim() ||
        colors.has(tee.color) ||
        !validHoles(tee.pars) ||
        !validHoles(tee.yards)
      )
        return false;
      colors.add(tee.color);
    }
  }
  return true;
}

export async function fetchCatalog(
  signal: AbortSignal,
  request = fetch,
): Promise<Course[]> {
  const response = await request(endpoint, {
    signal,
    cache: "no-store",
    headers: { "Cache-Control": "no-cache, no-store" },
  });
  if (!response.ok) throw Error("Catalog unavailable");
  const courses = await response.json();
  if (!validCourses(courses)) throw Error("Incomplete course catalog");
  return courses;
}
