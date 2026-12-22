import React, { useState } from "react";
import { View, Text, Pressable, StyleSheet, Alert } from "react-native";
import {
  type Round,
  counts,
  outcomes,
  summary,
  minimum,
  setScore,
  setDetails,
  relative,
} from "./round";
const labels = ["Putts", "Chips", "Bunker", "Penalties"];
function Key({
  title,
  on,
  press,
  disabled = false,
  hint,
}: {
  title: string;
  on?: boolean;
  press: () => void;
  disabled?: boolean;
  hint?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={hint ?? title}
      accessibilityState={{ selected: !!on, disabled }}
      disabled={disabled}
      onPress={press}
      style={[s.key, on && s.on, disabled && { opacity: 0.35 }]}
    >
      <Text style={[s.text, on && { color: "#10251e" }]}>{title}</Text>
    </Pressable>
  );
}
export function Scoring({
  r,
  save,
}: {
  r: Round;
  save: (next: Round) => void;
}) {
  const h = r.hole,
    par = r.tee.pars[h - 1],
    score = r.scores[h],
    d = r.details?.[h],
    min = minimum(d);
  const locked = r.finished;
  return (
    <View style={s.panel}>
      <View style={s.row}>
        <Text style={s.label}>Strokes</Text>
        {!locked && (
          <Key
            title="−"
            hint="Decrease strokes"
            disabled={!score || score <= min}
            press={() => save(setScore(r, score - 1))}
          />
        )}
        <Text style={s.number}>{score ?? "—"}</Text>
        {!locked && (
          <Key
            title="+"
            hint="Increase strokes"
            disabled={score === 99}
            press={() => save(setScore(r, (score ?? 0) + 1))}
          />
        )}
      </View>
      {!locked && (
        <View style={s.row}>
          {[par - 1, par, par + 1, par + 2].map((n) => (
            <Key
              key={n}
              title={n === par ? "Par" : String(n)}
              hint={n + " strokes"}
              on={score === n}
              disabled={n < min}
              press={() => save(setScore(r, n))}
            />
          ))}
        </View>
      )}
      {!locked && (
        <Text style={s.note}>
          Include penalties in strokes. Leave one stroke for the tee shot. Tap a
          selected result to clear it.
        </Text>
      )}
      {!!score && (
        <>
          {(["drive", "green"] as const).map((key) =>
            key === "drive" && par <= 3 ? null : (
              <View key={key} style={{ gap: 6 }}>
                <Text style={s.label}>
                  {key === "drive" ? "Fairway" : "Green in regulation"}
                </Text>
                {locked ? (
                  <Text style={s.text}>{d?.[key] ?? "—"}</Text>
                ) : (
                  <View style={s.row}>
                    {outcomes.map((o) => (
                      <Key
                        key={o}
                        title={o[0].toUpperCase() + o.slice(1)}
                        on={d?.[key] === o}
                        press={() =>
                          save(
                            setDetails(r, {
                              [key]: d?.[key] === o ? undefined : o,
                            }),
                          )
                        }
                      />
                    ))}
                  </View>
                )}
              </View>
            ),
          )}
          {counts.map((key, i) => {
            const v = d?.[key],
              name = labels[i];
            return (
              <View style={s.row} key={key}>
                <Text style={s.label}>{name}</Text>
                {!locked && (
                  <Key
                    title="−"
                    hint={"Decrease " + name}
                    disabled={!v}
                    press={() => save(setDetails(r, { [key]: (v ?? 0) - 1 }))}
                  />
                )}
                <Text style={s.number}>{v ?? "—"}</Text>
                {!locked && (
                  <>
                    <Key
                      title="+"
                      hint={"Increase " + name}
                      disabled={min >= score}
                      press={() => save(setDetails(r, { [key]: (v ?? 0) + 1 }))}
                    />
                    <Key
                      title={v == null ? "0" : "Clear"}
                      hint={(v == null ? "Zero " : "Clear ") + name}
                      press={() =>
                        save(
                          setDetails(r, { [key]: v == null ? 0 : undefined }),
                        )
                      }
                    />
                  </>
                )}
              </View>
            );
          })}
          {!locked && (
            <Key
              title="Clear hole score"
              press={() =>
                Alert.alert(
                  "Clear hole " + h + "?",
                  "This removes the score and stats. GPS shots stay saved.",
                  [
                    { text: "Cancel" },
                    {
                      text: "Clear",
                      style: "destructive",
                      onPress: () => save(setScore(r, 0)),
                    },
                  ],
                )
              }
            />
          )}
        </>
      )}
    </View>
  );
}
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
  return (
    <View style={s.cells}>
      {values.map((v, i) => (
        <Text
          key={i}
          style={[
            s.cell,
            i === 1 && { flex: 1.4 },
            (accent || i === 3) && { color: "#b6eb99", fontWeight: "800" },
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
        <Key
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
                      h === r.hole ? "#345d46" : h % 2 ? "#1c4032" : "#16362a",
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
const s = StyleSheet.create({
  panel: { backgroundColor: "#1c4032", padding: 14, gap: 12, borderRadius: 18 },
  table: { borderRadius: 14, overflow: "hidden", backgroundColor: "#234735" },
  row: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6 },
  key: {
    minWidth: 44,
    flexGrow: 1,
    minHeight: 46,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 8,
    backgroundColor: "#365c49",
    borderRadius: 12,
  },
  on: { backgroundColor: "#b6eb99" },
  label: { color: "#fffdf7", fontSize: 17, fontWeight: "700", flexGrow: 1 },
  text: { color: "#fffdf7", fontSize: 15, fontWeight: "600" },
  note: { color: "#c3d7cd", fontSize: 14, lineHeight: 20 },
  number: {
    color: "#b6eb99",
    textAlign: "center",
    fontSize: 21,
    fontWeight: "800",
    minWidth: 30,
  },
  cells: { flexDirection: "row", alignItems: "center", minHeight: 44 },
  cell: {
    flex: 1,
    textAlign: "center",
    color: "#fffdf7",
    fontSize: 13,
    fontVariant: ["tabular-nums"],
  },
});
