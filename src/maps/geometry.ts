type Coord = [number, number];
type Point = { lat: number; lng: number };
type Tee = { point: Coord; verified: boolean; method: string };
export type HoleMap = {
  number: number;
  tees: Record<string, Tee>;
  green: Coord;
  outline: Coord[];
  path: Coord[];
  fairways: Coord[][];
  water: Coord[][];
  sand: Coord[][];
  boxes: Coord[][];
};
export function validMap(value: unknown): value is HoleMap {
  const m = value as HoleMap;
  const coord = (p: Coord) =>
    Array.isArray(p) &&
    p.length === 2 &&
    p.every(Number.isFinite) &&
    Math.abs(p[0]) <= 180 &&
    Math.abs(p[1]) <= 90;
  const line = (p: Coord[]) =>
    Array.isArray(p) && p.length >= 2 && p.every(coord);
  return (
    Number.isInteger(m?.number) &&
    m.number > 0 &&
    coord(m.green) &&
    line(m.outline) &&
    line(m.path) &&
    [m.fairways, m.water, m.sand, m.boxes].every(
      (layer) => Array.isArray(layer) && layer.every(line),
    ) &&
    !!m.tees &&
    Object.values(m.tees).length > 0 &&
    Object.values(m.tees).every(
      (t) =>
        coord(t?.point) &&
        typeof t.verified === "boolean" &&
        typeof t.method === "string",
    ) &&
    m.path[0].some((n, i) => n !== m.green[i])
  );
}
export const point = ([lng, lat]: Coord): Point => ({ lat, lng });
export type XY = { x: number; y: number };
export const initial = { x: 0, y: 0, zoom: 1 };
export type Camera = typeof initial;
export function move(
  camera: Camera,
  from: XY,
  to: XY,
  factor: number,
  w: number,
  h: number,
) {
  const zoom = Math.min(6, Math.max(1, camera.zoom * factor));
  function shift(offset: number, start: number, end: number, size: number) {
    const bound = ((zoom - 1) * size) / 2;
    return Math.max(
      -bound,
      Math.min(
        bound,
        end - size / 2 - ((start - size / 2 - offset) * zoom) / camera.zoom,
      ),
    );
  }
  return {
    zoom,
    x: shift(camera.x, from.x, to.x, w),
    y: shift(camera.y, from.y, to.y, h),
  };
}
// Rotate local east/north axes so the green is above the back tee.
export function project(map: HoleMap, w: number, h: number, camera = initial) {
  const [lng, lat] = map.green,
    cos = Math.cos((lat * Math.PI) / 180);
  const dx = (map.path[0][0] - lng) * cos,
    dy = map.path[0][1] - lat;
  const length = Math.hypot(dx, dy),
    a = dx / length,
    b = dy / length;
  function rotate(p: Coord) {
    const x = (p[0] - lng) * cos,
      y = p[1] - lat;
    return { x: -b * x + a * y, y: a * x + b * y };
  }
  const frame = [
    ...map.path,
    ...map.outline,
    ...Object.values(map.tees).map((t) => t.point),
    ...map.boxes.flat(),
  ].map(rotate);
  const xs = frame.map((p) => p.x),
    ys = frame.map((p) => p.y);
  const left = Math.min(...xs),
    top = Math.min(...ys),
    right = Math.max(...xs),
    bottom = Math.max(...ys);
  const scale =
    Math.min((w - 64) / (right - left), (h - 72) / (bottom - top)) *
    camera.zoom;
  const cx = (left + right) / 2,
    cy = (top + bottom) / 2;
  function xy(p: Coord) {
    const r = rotate(p);
    return {
      x: w / 2 + camera.x + (r.x - cx) * scale,
      y: h / 2 + camera.y + (r.y - cy) * scale,
    };
  }
  function inverse(p: XY) {
    const x = (p.x - w / 2 - camera.x) / scale + cx,
      y = (p.y - h / 2 - camera.y) / scale + cy;
    return { lng: lng + (-b * x + a * y) / cos, lat: lat + a * x + b * y };
  }
  return {
    xy,
    inverse,
    position: (p: Point) => xy([p.lng, p.lat]),
    points: (ring: Coord[]) =>
      ring
        .map((p) => {
          const { x, y } = xy(p);
          return x + "," + y;
        })
        .join(" "),
  };
}
