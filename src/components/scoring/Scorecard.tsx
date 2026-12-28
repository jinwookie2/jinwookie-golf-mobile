import { useColors } from "../shared/theme";
import React, { useState } from "react";
import { View, Text, Pressable, ScrollView, Switch } from "react-native";
import { holeWidth, labels, useStyles } from "./scoringStyles";

import { type Round, counts, summary, relative } from "../../round";
const summaryWidth = 62;

function code(value?: string) {
  return value === "long" ? "Lg" : (value?.[0].toUpperCase() ?? "—");
}
function Column({
  values,
  accent = false,
}: {
  values: (string | number)[];
  accent?: boolean;
}) {
  const s = useStyles();
  const colors = useColors();
  return (
    <View style={[s.cells, accent && { width: summaryWidth }]}>
      {values.map((v, i) => (
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          key={i}
          style={[
            s.cell,
            i === 0 && { backgroundColor: colors.primary },
            (accent || i === 3) && { color: colors.primary, fontWeight: "800" },
            i === 0 && { color: colors.onPrimary, fontWeight: "800" },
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
  const [expanded, setExpanded] = useState(false);
  const all = summary(r);
  const holes = r.tee.pars.map((_, i) => i + 1);
  function total(label: string, t: typeof all) {
    return (
      <Column
        accent
        values={[
          label,
          t.yards,
          t.par,
          t.strokes || "—",
          t.delta,
          ...(expanded
            ? [
                t.drive.split("/")[0],
                t.green.split("/")[0],
                ...counts.map((k) => t.stat(k).total ?? "—"),
              ]
            : []),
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
          Swipe across the card. Tap a hole for details. A dash means untracked.
        </Text>
        <View style={s.row}>
          <Text style={s.label}>Extra stats</Text>
          <Switch
            accessibilityLabel="Extra stats"
            value={expanded}
            onValueChange={setExpanded}
            trackColor={{ true: colors.primary }}
            thumbColor={expanded ? colors.onPrimary : undefined}
          />
        </View>
      </View>
      <View style={s.table}>
        <Column
          accent
          values={[
            "Hole",
            "Yards",
            "Par",
            "Score",
            "+/−",
            ...(expanded ? ["Drive", "GIR", ...labels] : []),
          ]}
        />
        <ScrollView
          horizontal
          directionalLockEnabled
          contentOffset={{
            x:
              Math.max(0, r.hole - 2) * holeWidth +
              (r.hole > 9 ? summaryWidth : 0),
            y: 0,
          }}
        >
          {Array.from({ length: Math.ceil(holes.length / 9) }, (_, i) => {
            const nine = holes.slice(i * 9, i * 9 + 9);
            return (
              <React.Fragment key={i}>
                {nine.map((h) => {
                  const d = r.details?.[h],
                    score = r.scores[h],
                    par = r.tee.pars[h - 1];
                  return (
                    <Pressable
                      key={h}
                      accessibilityRole="button"
                      accessibilityState={{ selected: h === r.hole }}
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
                      <Column
                        values={[
                          h,
                          r.tee.yards[h - 1],
                          par,
                          score ?? "—",
                          score ? relative(score - par) : "—",
                          ...(expanded
                            ? [
                                par <= 3 ? "·" : code(d?.drive),
                                code(d?.green),
                                ...counts.map((k) => d?.[k] ?? "—"),
                              ]
                            : []),
                        ]}
                      />
                    </Pressable>
                  );
                })}
                {total(i ? "In" : "Out", summary(r, nine))}
              </React.Fragment>
            );
          })}
          {total("Total", all)}
        </ScrollView>
      </View>
      {expanded && (
        <>
          <Text style={s.note}>
            H hit · L left · R right · S short · Lg long · M miss
          </Text>
          <View style={s.panel}>
            {counts.map((k, i) => (
              <Text key={k} style={s.text}>
                {labels[i]} {all.stat(k).total ?? "—"} · {all.stat(k).tracked}{" "}
                holes tracked
              </Text>
            ))}
          </View>
        </>
      )}
    </>
  );
}
