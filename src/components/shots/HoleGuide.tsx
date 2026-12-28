import React, { useRef, useState } from "react";
import { View, Text, Linking, type GestureResponderEvent } from "react-native";
import Svg, {
  Circle,
  Polygon,
  Polyline,
  Line,
  Text as Label,
} from "react-native-svg";
import {
  initial,
  move,
  point,
  project,
  validMap,
  type XY,
  type HoleMap,
} from "../../maps/geometry";
import rockleigh from "../../maps/rockleigh.json";
import bundled from "../../maps/overpeck.json";
import { yards, type Mark, type Point } from "../../shots";
import type { Round } from "../../round";
import { useGolf } from "../../GolfProvider";
import { useStyles } from "../shared/styles";
import { Button } from "../shared/Button";

const fallback = new Map<string, HoleMap[]>([
  ["overpeck", (bundled as unknown[]).filter(validMap)],
  ["rockleigh-red-white", (rockleigh as unknown[]).filter(validMap)],
]);
const height = 370;
const colors: Record<string, string> = {
  white: "#fff",
  red: "#ff6060",
  gold: "#ffd258",
  black: "#151d24",
  green: "#0cbb64",
  burgundy: "#971d47",
};
export function HoleGuide({ r, fix }: { r: Round; fix?: Mark }) {
  const { catalog } = useGolf();
  const course = catalog.courses.find((c) =>
    r.courseId ? c.id === r.courseId : c.name === r.course,
  );
  const id = r.courseId ?? course?.id;
  const map =
    course?.maps?.find((m) => m.number === r.hole) ??
    fallback.get(id ?? "")?.find((m) => m.number === r.hole);
  if (!map) return null;
  return (
    <Guide
      key={r.id + ":" + r.hole}
      map={map}
      color={r.tee.color.toLowerCase()}
      marks={r.marks[r.hole] ?? []}
      fix={r.finished ? undefined : fix}
    />
  );
}
function touch(e: GestureResponderEvent) {
  const [a, b] = e.nativeEvent.touches;
  const x = a?.locationX ?? e.nativeEvent.locationX,
    y = a?.locationY ?? e.nativeEvent.locationY;
  return b
    ? {
        x: (x + b.locationX) / 2,
        y: (y + b.locationY) / 2,
        gap: Math.hypot(x - b.locationX, y - b.locationY),
      }
    : { x, y, gap: 0 };
}
function Guide({
  map,
  color,
  marks,
  fix,
}: {
  map: HoleMap;
  color: string;
  marks: Mark[];
  fix?: Mark;
}) {
  const s = useStyles();
  const [width, size] = useState(300);
  const [camera, setCamera] = useState(initial);
  const [target, select] = useState<Point>();
  const [open, toggle] = useState(true);
  const gesture = useRef<{
    start: XY;
    last: ReturnType<typeof touch>;
    drag: boolean;
  } | null>(null);
  const { xy, position, inverse, points } = project(map, width, height, camera);
  const tee = map.tees[color] ?? Object.values(map.tees)[0],
    green = point(map.green);
  const live = fix && yards(fix, green) < 1000 ? fix : undefined;
  const origin = live ?? point(tee.point);
  const start = position(origin),
    end = position(target ?? green),
    flag = position(green);
  const center = { x: width / 2, y: height / 2 };
  const zoom = (factor: number) =>
    setCamera((c) => move(c, center, center, factor, width, height));
  function drag(e: GestureResponderEvent) {
    const g = gesture.current;
    if (!g) return;
    const next = touch(e),
      prev = g.last;
    g.last = next;
    if (next.gap || Math.hypot(next.x - g.start.x, next.y - g.start.y) > 6)
      g.drag = true;
    if (g.drag && !!next.gap === !!prev.gap)
      setCamera((c) =>
        move(c, prev, next, next.gap ? next.gap / prev.gap : 1, width, height),
      );
  }
  return (
    <View style={s.hero}>
      <View style={s.row}>
        <Text style={[s.kicker, { flex: 1 }]}>
          HOLE {map.number} · {live ? "GPS" : tee.verified ? "TEE" : "EST. TEE"}
        </Text>
        <Button
          label={open ? "Hide map" : "Show map"}
          action={() => toggle(!open)}
        />
      </View>
      {open && (
        <>
          <Text style={s.line}>
            {Math.round(yards(origin, target ?? green))} yd to{" "}
            {target ? "target" : "green center"}
            {target
              ? " · " + Math.round(yards(target, green)) + " yd left"
              : ""}
          </Text>
          <View
            style={{
              height,
              backgroundColor: "#163f35",
              borderRadius: 16,
              overflow: "hidden",
            }}
            onLayout={(e) => size(Math.max(100, e.nativeEvent.layout.width))}
            onStartShouldSetResponder={() => true}
            onResponderGrant={(e) => {
              const p = touch(e);
              gesture.current = { start: p, last: p, drag: !!p.gap };
            }}
            onResponderStart={(e) => {
              if (gesture.current && e.nativeEvent.touches.length > 1)
                gesture.current.drag = true;
            }}
            onResponderTerminationRequest={() =>
              camera.zoom === 1 && !gesture.current?.last.gap
            }
            onResponderTerminate={() => (gesture.current = null)}
            onResponderMove={drag}
            onResponderRelease={(e) => {
              const g = gesture.current;
              if (g && !g.drag) select(inverse(g.start));
              gesture.current = null;
            }}
          >
            <View pointerEvents="none">
              <Svg width={width} height={height}>
                {(
                  [
                    [map.fairways, "#438955"],
                    [map.water, "#397fa1"],
                    [map.sand, "#eed19b"],
                    [map.boxes, "#77a75f"],
                    [[map.outline], "#9ed673"],
                  ] as const
                ).map(([rings, fill]) =>
                  rings.map((ring, i) => (
                    <Polygon
                      key={fill + i}
                      points={points(ring)}
                      fill={fill}
                      stroke="#ffffff45"
                    />
                  )),
                )}
                <Polyline
                  points={points(map.path)}
                  fill="none"
                  stroke="#ffffff99"
                  strokeDasharray="4 5"
                />
                {Object.entries(map.tees).map(([name, t]) => (
                  <Circle
                    key={name}
                    {...circle(xy(t.point))}
                    r={name === color ? 6 : 4}
                    fill={colors[name] ?? "#fff"}
                    stroke={name === color ? "#fff" : "#173426"}
                    strokeWidth={2}
                  />
                ))}
                <Line
                  x1={flag.x}
                  y1={flag.y}
                  x2={flag.x}
                  y2={flag.y - 22}
                  stroke="white"
                  strokeWidth={2}
                />
                <Polygon
                  points={`${flag.x},${flag.y - 23} ${flag.x + 15},${flag.y - 18} ${flag.x},${flag.y - 13}`}
                  fill="#ff6256"
                />
                {target && (
                  <Polyline
                    points={[start, end, flag]
                      .map((p) => p.x + "," + p.y)
                      .join(" ")}
                    stroke="#ffe374"
                    strokeWidth={2}
                    fill="none"
                    strokeDasharray="5 4"
                  />
                )}
                {marks.map((m, i) => {
                  const next = marks[i + 1] ?? live;
                  if (!m.club || !next) return null;
                  const a = position(m),
                    b = position(next);
                  return (
                    <React.Fragment key={i}>
                      <Line
                        x1={a.x}
                        y1={a.y}
                        x2={b.x}
                        y2={b.y}
                        stroke="#fff"
                        strokeWidth={2}
                      />
                      <Circle {...circle(a)} r={3} fill="#fff" />
                      <Label
                        x={(a.x + b.x) / 2}
                        y={(a.y + b.y) / 2 - 6}
                        textAnchor="middle"
                        fontSize={12}
                        fontWeight="bold"
                        fill="white"
                        stroke="#102920"
                        strokeWidth={0.45}
                      >
                        {m.club.name +
                          " · " +
                          Math.round(yards(m, next)) +
                          " yd"}
                      </Label>
                    </React.Fragment>
                  );
                })}
                {live && (
                  <Circle
                    {...circle(start)}
                    r={7}
                    fill="#248bff"
                    stroke="white"
                    strokeWidth={2}
                  />
                )}
                {target && (
                  <Circle
                    {...circle(end)}
                    r={6}
                    fill="#ffda58"
                    stroke="#172e26"
                    strokeWidth={2}
                  />
                )}
              </Svg>
            </View>
          </View>
          <View style={s.row}>
            <Button
              label="−"
              hint="Zoom out"
              action={() => zoom(0.67)}
              disabled={camera.zoom <= 1}
            />
            <Button
              label="+"
              hint="Zoom in"
              action={() => zoom(1.5)}
              disabled={camera.zoom >= 6}
            />
            <Button
              label="Reset"
              action={() => {
                setCamera(initial);
                select(undefined);
              }}
            />
          </View>
          <Text style={s.caption}>
            Tap to measure · Pinch to zoom · Drag when zoomed
          </Text>
          {!tee.verified && (
            <Text style={s.caption}>
              Estimated tees
              {tee.method.startsWith("path")
                ? " · Selected tee based on yardage only"
                : ""}
              . Flag marks green center.
            </Text>
          )}
          <Text
            accessibilityRole="link"
            onPress={() =>
              void Linking.openURL("https://www.openstreetmap.org/copyright")
            }
            style={s.caption}
          >
            © OpenStreetMap contributors · ODbL
          </Text>
        </>
      )}
    </View>
  );
}
function circle({ x, y }: XY) {
  return { cx: x, cy: y };
}
