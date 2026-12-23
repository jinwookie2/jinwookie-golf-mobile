import type { Details, Round, Tee } from "../round";
import type { Mark } from "../shots";

type Score = {
  strokes: number;
  drive: Details["drive"] | null;
  gir: boolean | null;
  girMiss: Exclude<Details["green"], "miss" | "hit"> | null;
  putts: number | null;
  chips: number | null;
  greensideBunkerShots: number | null;
  penalties: number | null;
};
export type Data = {
  courseId: string;
  color: string;
  playedOn: string;
  finished: boolean;
  scores: { number: number; score: Score }[];
  tracks: { number: number; marks: Mark[] }[];
};
export type Snapshot = {
  id: string;
  version: string;
  data: Data;
  course: string;
  tee: Tee;
};
export type Course = { id: string; name: string; tees: Tee[] };
export function playedOn(r: Pick<Round, "id" | "playedOn">) {
  if (r.playedOn) return r.playedOn;
  const date = new Date(Number(r.id));
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

// Only these two layouts shipped before rounds stored a stable course ID.
// Keep historical names independent of catalog availability and future renames.
const legacyIds = new Map([
  ["Overpeck Golf Course", "overpeck"],
  ["Rockleigh Golf Course (Red/White)", "rockleigh-red-white"],
]);

// Send a whitelist of golf fields. Walk routes, live GPS readings
// and the last viewed hole are device state.
export function encode(r: Round): Data {
  const courseId = r.courseId ?? legacyIds.get(r.course);
  if (!courseId) throw Error("Unknown course");
  const scores = Object.keys(r.scores)
    .map(Number)
    .map((number) => {
      const d = r.details?.[number] ?? {},
        green = d.green;
      return {
        number,
        score: {
          strokes: r.scores[number],
          drive: d.drive ?? null,
          gir: green == null ? null : green === "hit",
          girMiss: green === "hit" || green === "miss" ? null : (green ?? null),
          putts: d.putts ?? null,
          chips: d.chips ?? null,
          greensideBunkerShots: d.greensideBunkerShots ?? null,
          penalties: d.penalties ?? null,
        },
      };
    });
  const tracks = Object.keys(r.marks)
    .map(Number)
    .filter((i) => r.marks[i].length)
    .map((number) => ({ number, marks: r.marks[number] }));
  return {
    courseId,
    color: r.tee.color,
    playedOn: playedOn(r),
    finished: r.finished,
    scores,
    tracks,
  };
}

export function decode(row: Snapshot, local?: Round): Round {
  const { courseId, playedOn, finished, scores, tracks } = row.data;
  const details: Record<number, Details> = {};
  const strokes: Round["scores"] = {};
  const marks: Round["marks"] = {};
  for (const { number, score: s } of scores) {
    strokes[number] = s.strokes;
    details[number] = {
      drive: s.drive ?? undefined,
      green: s.gir == null ? undefined : s.gir ? "hit" : (s.girMiss ?? "miss"),
      putts: s.putts ?? undefined,
      chips: s.chips ?? undefined,
      greensideBunkerShots: s.greensideBunkerShots ?? undefined,
      penalties: s.penalties ?? undefined,
    };
  }
  for (const t of tracks) marks[t.number] = t.marks;
  const pending = tracks.find((t) => t.marks.at(-1)?.club)?.number;
  const firstMissing = row.tee.pars.findIndex((_, i) => !strokes[i + 1]) + 1;
  const hole =
    local?.hole ??
    (finished ? 1 : pending || firstMissing || row.tee.pars.length);
  return {
    id: local?.id ?? row.id,
    courseId,
    course: row.course,
    playedOn,
    tee: row.tee,
    finished,
    scores: strokes,
    details,
    marks,
    hole,
  };
}

// PostgreSQL JSONB does not keep key order.
export function equal(a: unknown, b: unknown) {
  function canonical(value: unknown): string {
    return JSON.stringify(value, (_, v) =>
      v && typeof v === "object" && !Array.isArray(v)
        ? Object.fromEntries(
            Object.keys(v)
              .sort()
              .map((k) => [k, v[k]]),
          )
        : v,
    );
  }
  return canonical(a) === canonical(b);
}
