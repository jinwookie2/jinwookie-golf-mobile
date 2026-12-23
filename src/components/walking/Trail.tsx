import React, { useState } from "react";
import { View, Text } from "react-native";
import { styles as s } from "../shared/styles";
import type { route } from "../../activity";
export function Trail({ points }: { points: ReturnType<typeof route> }) {
  const [width, measure] = useState(0);
  const origin = points[0];
  const cos = Math.cos((origin.lat * Math.PI) / 180);
  const sample = points.filter(
    (_, i) =>
      i % Math.ceil(points.length / 400) === 0 || i === points.length - 1,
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
        accessible
        accessibilityLabel="GPS walking route, north up"
        style={{ height: 164, backgroundColor: "#112d24", borderRadius: 16 }}
        onLayout={(e) => measure(e.nativeEvent.layout.width)}
      >
        {width > 24 &&
          sample.map((p, i) => {
            const end = i === sample.length - 1,
              size = end || i === 0 ? 10 : 4;
            return (
              <View
                key={p.at}
                style={{
                  position: "absolute",
                  left: width / 2 + (xs[i] - left - dx / 2) * scale - size / 2,
                  top: 82 + (ys[i] - top - dy / 2) * scale - size / 2,
                  width: size,
                  height: size,
                  borderRadius: size,
                  backgroundColor: end
                    ? "#7acfff"
                    : i === 0
                      ? "#ffce86"
                      : "#b6eb99",
                }}
              />
            );
          })}
      </View>
      <Text style={s.caption}>North up · Gold start · Blue latest</Text>
    </View>
  );
}
