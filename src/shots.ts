export type Point = { lat: number; lng: number };
export type Mark = Point & {
  accuracyMeters: number;
  at: string;
  club: { id: string; name: string } | null;
  estimated?: true;
};

export function yards(a: Point, b: Point) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) *
      Math.cos(b.lat * rad) *
      Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return (2 * 6371008.8 * Math.asin(Math.sqrt(Math.min(1, h)))) / 0.9144;
}

export function cancelShot(marks: Mark[]): Mark[] {
  const last = marks.at(-1);
  if (!last?.club) return marks;
  const previous = marks.slice(0, -1);
  // A consecutive club tap also recorded the previous shot's endpoint.
  if (previous.at(-1)?.club) previous.push({ ...last, club: null });
  return previous;
}

export function walkYards(points: (Point & { segment: number })[]) {
  return points.reduce((total, point, index) => {
    const prev = points[index - 1];
    return prev && point.segment === prev.segment
      ? total + yards(prev, point)
      : total;
  }, 0);
}

export type WalkPoint = Point & {
  at: number;
  accuracy: number;
  segment: number;
};
export type ShotClub = NonNullable<Mark["club"]>;
export function walkMark(p: WalkPoint): Mark {
  return {
    lat: p.lat,
    lng: p.lng,
    accuracyMeters: p.accuracy,
    at: new Date(p.at).toISOString(),
    club: null,
    estimated: true,
  };
}
export function estimate(a: Mark, b: Mark, percent: number): Mark {
  if (!(percent > 0 && percent < 100))
    throw Error("Choose a point inside the shot.");
  const mix = (x: number, y: number) => x + ((y - x) * percent) / 100;
  return {
    lat: mix(a.lat, b.lat),
    lng: mix(a.lng, b.lng),
    at: new Date(mix(Date.parse(a.at), Date.parse(b.at))).toISOString(),
    accuracyMeters: Math.max(
      a.accuracyMeters,
      b.accuracyMeters,
      yards(a, b) * 0.9144,
    ),
    estimated: true,
    club: null,
  };
}
export function splitShot(
  marks: Mark[],
  index: number,
  point: Mark,
  club: ShotClub,
) {
  const a = marks[index],
    b = marks[index + 1],
    t = Date.parse(point.at);
  if (!a?.club || !b || !(Date.parse(a.at) < t && t < Date.parse(b.at)))
    throw Error("Select a position between those shots.");
  return [
    ...marks.slice(0, index + 1),
    { ...point, club, estimated: true as const },
    ...marks.slice(index + 1),
  ];
}
export function recover(
  marks: Mark[],
  a: WalkPoint,
  b: WalkPoint,
  club: ShotClub,
) {
  if (a.segment !== b.segment || a.at >= b.at)
    throw Error("Choose two points on the same uninterrupted walk.");
  const i = marks.findIndex((m) => Date.parse(m.at) >= a.at);
  const pos = i < 0 ? marks.length : i;
  if (marks[pos - 1]?.club || (marks[pos] && Date.parse(marks[pos].at) <= b.at))
    throw Error(
      "This overlaps a tracked shot. Use Insert missed shot instead.",
    );
  return [
    ...marks.slice(0, pos),
    { ...walkMark(a), club },
    walkMark(b),
    ...marks.slice(pos),
  ];
}
export function removeShot(marks: Mark[], i: number) {
  if (!marks[i]?.club) return marks;
  const result = marks.slice();
  // Keep locations shared with earlier or later shots.
  if (!marks[i + 1]?.club) result.splice(i + 1, 1);
  if (marks[i - 1]?.club) result[i] = { ...marks[i], club: null };
  else result.splice(i, 1);
  return result;
}
