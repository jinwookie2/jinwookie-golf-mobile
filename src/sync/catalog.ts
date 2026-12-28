import { validMap } from "../maps/geometry.ts";
import { catalogPath } from "../golf.ts";
import type { Course } from "./snapshot";

export type Catalog = { at: number; courses: Course[] };
const endpoint =
  "https://jinwookie-golf-api.vercel.app" + catalogPath + "?maps=1";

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
    if (course.maps !== undefined) {
      if (Array.isArray(course.maps))
        course.maps = course.maps.filter(validMap);
      else delete course.maps;
    }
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

export function readCatalog(value?: string): Catalog {
  if (value) {
    try {
      const cached = JSON.parse(value);
      if (Number.isFinite(cached?.at) && validCourses(cached.courses))
        return cached;
    } catch {
      // Treat unreadable preferences as a first launch.
    }
  }
  return { at: 0, courses: [] };
}

export async function fetchCatalog(
  signal: AbortSignal,
  request = fetch,
): Promise<Catalog> {
  const response = await request(endpoint, { signal });
  if (!response.ok) throw Error("Catalog unavailable");
  const courses = await response.json();
  if (!validCourses(courses)) throw Error("Incomplete course catalog");
  return { at: Date.now(), courses };
}
