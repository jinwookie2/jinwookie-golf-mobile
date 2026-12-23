import { useColors } from "../shared/theme";
import React, { useState } from "react";
import { View, Text, Pressable } from "react-native";
import { labels, useStyles } from "./scoringStyles";
import { ScoreButton } from "./ScoreButton";
import { type Round, counts, summary, relative } from "../../round";
function code(value?: string) {
  return value === "long" ? "Lg" : (value?.[0].toUpperCase() ?? "—");
}
function Cells({
  values,
  accent = false,
}: {
  values: (string | number)[];
  accent?: boolean;
}) {
  const s = useStyles();
  const colors = useColors();
  return (
    <View style={s.cells}>
      {values.map((v, i) => (
        <Text
          key={i}
          style={[
            s.cell,
            i === 1 && { flex: 1.4 },
            (accent || i === 3) && { color: colors.primary, fontWeight: "800" },
          ]}
        >
          {v}
        </Text>
      ))}
    </View>
  );
}
export function Scorecard({
  r,
  choose,
}: {
  r: Round;
  choose: (h: number) => void;
}) {
  const s = useStyles();
  const colors = useColors();
  const [stats, toggle] = useState(false);
  const all = summary(r);
  const holes = r.tee.pars.map((_, i) => i + 1);
  function total(label: string, t: typeof all) {
    return (
      <Cells
        accent
        values={[
          label,
          t.yards,
          t.par,
          t.strokes || "—",
          t.delta,
          ...(stats
            ? counts.slice(1).map((k) => t.stat(k).total ?? "—")
            : [
                t.stat("putts").total ?? "—",
                t.drive.split("/")[0],
                t.green.split("/")[0],
              ]),
        ]}
      />
    );
  }
  return (
    <>
      <View style={s.panel}>
        <Text style={s.label}>
          {all.played}/{holes.length} scored · {all.strokes} strokes ·{" "}
          {all.delta}
        </Text>
        <Text style={s.text}>
          Fairways {all.drive} • GIR {all.green}
        </Text>
        <Text style={s.note}>
          Tap a hole for details. A dash means untracked.
        </Text>
        <ScoreButton
          title={
            stats
              ? "Show putts, fairways & greens"
              : "Show chips, bunker & penalties"
          }
          press={() => toggle(!stats)}
        />
      </View>
      {Array.from({ length: Math.ceil(holes.length / 9) }, (_, i) => {
        const nine = holes.slice(i * 9, i * 9 + 9);
        return (
          <View key={i} style={s.table}>
            <Cells
              accent
              values={[
                "Hole",
                "Yd",
                "Par",
                "Scr",
                "+/-",
                ...(stats ? ["Ch", "Bk", "Pen"] : ["Putt", "FW", "GIR"]),
              ]}
            />
            {nine.map((h) => {
              const d = r.details?.[h],
                score = r.scores[h],
                par = r.tee.pars[h - 1];
              return (
                <Pressable
                  key={h}
                  accessibilityRole="button"
                  accessibilityLabel={
                    "Hole " +
                    h +
                    ", par " +
                    par +
                    ", score " +
                    (score ?? "unscored")
                  }
                  onPress={() => choose(h)}
                  style={{
                    backgroundColor:
                      h === r.hole
                        ? colors.selected
                        : h % 2
                          ? colors.card
                          : colors.stripe,
                  }}
                >
                  <Cells
                    values={[
                      h,
                      r.tee.yards[h - 1],
                      par,
                      score ?? "—",
                      score ? relative(score - par) : "—",
                      ...(stats
                        ? counts.slice(1).map((k) => d?.[k] ?? "—")
                        : [
                            d?.putts ?? "—",
                            par <= 3 ? "·" : code(d?.drive),
                            code(d?.green),
                          ]),
                    ]}
                  />
                </Pressable>
              );
            })}
            {total(i ? "In" : "Out", summary(r, nine))}
          </View>
        );
      })}
      {total("All", all)}
      <Text style={s.note}>
        {stats
          ? "Ch = chips · Bk = greenside bunker shots · Pen = penalties"
          : "H hit · L left · R right · S short · Lg long · M miss"}
      </Text>
      <View style={s.panel}>
        {counts.map((k, i) => (
          <Text key={k} style={s.text}>
            {labels[i]} {all.stat(k).total ?? "—"} · {all.stat(k).tracked} holes
            tracked
          </Text>
        ))}
      </View>
    </>
  );
}
