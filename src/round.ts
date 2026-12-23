import { playedOn } from "./sync/snapshot.ts";
import type { Mark } from "./shots";
export type Tee = { color: string; yards: number[]; pars: number[] };
export type Round = {
  id: string;
  course: string;
  courseId?: string;
  playedOn?: string;
  tee: Tee;
  hole: number;
  finished: boolean;
  marks: Record<number, Mark[]>;
  scores: Record<number, number>;
  details?: Record<number, Details>;
};
export function startRound(course: string, tee: Tee): Round {
  const id = String(Date.now());
  return {
    id,
    playedOn: playedOn({ id }),
    course,
    tee,
    hole: 1,
    finished: false,
    marks: {},
    scores: {},
  };
}
export function setMarks(r: Round, marks: Mark[]): Round {
  return { ...r, marks: { ...r.marks, [r.hole]: marks } };
}
export function setScore(r: Round, n: number): Round {
  if (
    r.finished ||
    !Number.isInteger(n) ||
    (n > 0 && n < minimum(r.details?.[r.hole]))
  )
    return r;
  const scores = { ...r.scores };
  if (n < 1) {
    const details = { ...r.details };
    delete details[r.hole];
    delete scores[r.hole];
    return { ...r, scores, details };
  } else scores[r.hole] = Math.min(n, 99);
  return { ...r, scores };
}

export const counts = [
  "putts",
  "chips",
  "greensideBunkerShots",
  "penalties",
] as const;
export const outcomes = [
  "hit",
  "left",
  "right",
  "short",
  "long",
  "miss",
] as const;
type Outcome = (typeof outcomes)[number];
export type Details = Partial<
  Record<(typeof counts)[number], number> & Record<"drive" | "green", Outcome>
>;
export function minimum(d: Details = {}) {
  return 1 + counts.reduce((sum, key) => sum + (d[key] ?? 0), 0);
}
export function setDetails(r: Round, patch: Details): Round {
  const h = r.hole;
  const d = { ...r.details?.[h], ...patch };
  if (
    r.finished ||
    !r.scores[h] ||
    minimum(d) > r.scores[h] ||
    counts.some((k) => d[k] != null && (!Number.isInteger(d[k]) || d[k]! < 0))
  )
    return r;
  if (r.tee.pars[h - 1] <= 3) delete d.drive;
  return { ...r, details: { ...r.details, [h]: d } };
}
export function relative(n: number) {
  return n === 0 ? "E" : n > 0 ? "+" + n : String(n);
}
export function summary(r: Round, holes = r.tee.pars.map((_, i) => i + 1)) {
  const played = holes.filter((h) => r.scores[h]);
  const sum = (a: number[]) => a.reduce((s, n) => s + n, 0);
  const strokes = sum(played.map((h) => r.scores[h]));
  const rate = (key: "drive" | "green") => {
    const tracked = played.filter(
      (h) =>
        (key === "green" || r.tee.pars[h - 1] > 3) && r.details?.[h]?.[key],
    );
    const hits = tracked.filter((h) => r.details?.[h]?.[key] === "hit").length;
    return tracked.length
      ? hits +
          "/" +
          tracked.length +
          " · " +
          Math.round((1000 * hits) / tracked.length) / 10 +
          "%"
      : "—";
  };
  const stat = (key: (typeof counts)[number]) => {
    const values = played.flatMap((h) => r.details?.[h]?.[key] ?? []);
    return {
      total: values.length ? sum(values) : null,
      tracked: values.length,
    };
  };
  return {
    played: played.length,
    strokes,
    delta: played.length
      ? relative(strokes - sum(played.map((h) => r.tee.pars[h - 1])))
      : "—",
    par: sum(holes.map((h) => r.tee.pars[h - 1])),
    yards: sum(holes.map((h) => r.tee.yards[h - 1])),
    stat,
    drive: rate("drive"),
    green: rate("green"),
  };
}
