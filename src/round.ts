import type { Mark } from "./shots";
export type Tee = { color: string; yards: number[]; pars: number[] };
export type Round = {
  id: string;
  course: string;
  tee: Tee;
  hole: number;
  finished: boolean;
  marks: Record<number, Mark[]>;
  scores: Record<number, number>;
};
export function startRound(course: string, tee: Tee): Round {
  return {
    id: String(Date.now()),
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
  const scores = { ...r.scores };
  if (n < 1) delete scores[r.hole];
  else scores[r.hole] = Math.min(n, 99);
  return { ...r, scores };
}
