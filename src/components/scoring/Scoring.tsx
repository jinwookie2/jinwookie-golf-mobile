import React from "react";
import { View, Text, Alert } from "react-native";
import { labels, useStyles } from "./scoringStyles";
import { ScoreButton } from "./ScoreButton";
import {
  type Round,
  counts,
  outcomes,
  minimum,
  setScore,
  setDetails,
} from "../../round";
export function Scoring({
  r,
  save,
}: {
  r: Round;
  save: (next: Round) => void;
}) {
  const s = useStyles();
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
          <ScoreButton
            title="−"
            hint="Decrease strokes"
            disabled={!score || score <= min}
            press={() => save(setScore(r, score - 1))}
          />
        )}
        <Text style={s.number}>{score ?? "—"}</Text>
        {!locked && (
          <ScoreButton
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
            <ScoreButton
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
                      <ScoreButton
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
                  <ScoreButton
                    title="−"
                    hint={"Decrease " + name}
                    disabled={!v}
                    press={() => save(setDetails(r, { [key]: (v ?? 0) - 1 }))}
                  />
                )}
                <Text style={s.number}>{v ?? "—"}</Text>
                {!locked && (
                  <>
                    <ScoreButton
                      title="+"
                      hint={"Increase " + name}
                      disabled={min >= score}
                      press={() => save(setDetails(r, { [key]: (v ?? 0) + 1 }))}
                    />
                    <ScoreButton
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
            <ScoreButton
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
