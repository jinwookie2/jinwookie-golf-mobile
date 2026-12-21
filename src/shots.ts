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
