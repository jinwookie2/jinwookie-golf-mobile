import { useColors } from "../shared/theme";
import React, { useState } from "react";
import { View, Text } from "react-native";
import { useStyles } from "../shared/styles";
import type { route } from "../../activity";
export function Trail({
  points,
  selected,
  onPick,
}: {
  points: ReturnType<typeof route>;
  selected?: number;
  onPick?: (i: number) => void;
}) {
  const s = useStyles();
  const colors = useColors();
  const [width, measure] = useState(0);
  const origin = points[0];
  const cos = Math.cos((origin.lat * Math.PI) / 180);
  const sample = points.filter(
    (_, i) =>
      i === selected ||
      i % Math.ceil(points.length / 400) === 0 ||
      i === points.length - 1,
  );
  const xs = sample.map((p) => (p.lng - origin.lng) * cos),
    ys = sample.map((p) => origin.lat - p.lat);
  const left = Math.min(...xs),
    top = Math.min(...ys);
  const dx = Math.max(...xs) - left,
    dy = Math.max(...ys) - top;
  const scale = Math.min(
    (width - 24) / Math.max(dx, 0.0001),
    140 / Math.max(dy, 0.0001),
  );
  return (
    <View>
      <View
        onStartShouldSetResponder={() => !!onPick}
        onResponderRelease={(e) => {
          if (!onPick || width <= 24) return;
          const { locationX: x, locationY: y } = e.nativeEvent;
          let best = Infinity;
          let index = 0;
          points.forEach((point, i) => {
            const distance = Math.hypot(
              width / 2 + (point.lng * cos - left - dx / 2) * scale - x,
              82 + (-point.lat - top - dy / 2) * scale - y,
            );
            if (distance < best) {
              best = distance;
              index = i;
            }
          });
          onPick(index);
        }}
        accessible
        accessibilityLabel="GPS walking route, north up"
        style={{ height: 164, backgroundColor: colors.trail, borderRadius: 16 }}
        onLayout={(e) => measure(e.nativeEvent.layout.width)}
      >
        {width > 24 &&
          sample.map((p, i) => {
            const chosen = points[selected ?? -1] === p,
              end = i === sample.length - 1,
              size = chosen ? 16 : end || i === 0 ? 10 : 4;
            return (
              <View
                key={p.at}
                pointerEvents="none"
                style={{
                  position: "absolute",
                  zIndex: chosen ? 1 : 0,
                  left: width / 2 + (xs[i] - left - dx / 2) * scale - size / 2,
                  top: 82 + (ys[i] - top - dy / 2) * scale - size / 2,
                  width: size,
                  height: size,
                  borderRadius: size,
                  backgroundColor: chosen
                    ? colors.pin
                    : end
                      ? colors.end
                      : i === 0
                        ? colors.start
                        : colors.primary,
                }}
              />
            );
          })}
      </View>
      <Text style={s.caption}>
        {onPick
          ? "Tap the trail · Pink marks your selection"
          : "North up · Gold start · Blue latest"}
      </Text>
    </View>
  );
}
