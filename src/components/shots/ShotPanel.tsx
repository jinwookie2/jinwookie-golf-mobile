import { ShotHistory } from "./ShotHistory";
import React from "react";
import { View, Text } from "react-native";
import { useStyles } from "../shared/styles";
import { Button } from "../shared/Button";
import type { Club } from "../../bag";
import { setScore, setMarks, minimum, type Round } from "../../round";
import { yards, cancelShot, type Mark, type WalkPoint } from "../../shots";
import { gpsAccuracy } from "../../accuracy";
type Props = {
  walk: WalkPoint[];
  r: Round;
  gps: boolean;
  setGps: (value: boolean) => void;
  reading?: Mark;
  time: number;
  undo?: Mark[];
  setUndo: (marks?: Mark[]) => void;
  say: (message: string) => void;
  clubs: Club[];
  manage: React.ReactNode;
  persist: (round: Round) => void;
};
export function ShotPanel({
  walk,
  r,
  gps,
  setGps,
  reading,
  time,
  undo,
  setUndo,
  say,
  clubs,
  manage,
  persist,
}: Props) {
  const s = useStyles();
  const h = r.hole,
    marks = r.marks[h] ?? [],
    last = marks.at(-1);
  const fresh =
    gps && reading && time - Date.parse(reading.at) < 15000
      ? reading
      : undefined;
  const quality = fresh && gpsAccuracy(fresh.accuracyMeters);
  const fix = quality === "Weak" ? undefined : fresh;
  function save(next: Mark[], revert = false) {
    persist(setMarks(r, next));
    setUndo(revert ? undefined : marks);
  }
  function tap(club: Club | null) {
    if (!fix || Date.now() - Date.parse(fix.at) > 15000) {
      say("Wait for a fresh GPS reading.");
      return;
    }
    say("");
    save([
      ...marks,
      { ...fix, club: club ? { name: club.name, id: club.id } : null },
    ]);
  }
  return (
    <>
      {!r.finished && (
        <>
          <View style={s.hero}>
            <Text style={s.kicker}>
              {last?.club
                ? last.club.name + "   /   TRACKING"
                : "SHOT DISTANCE"}
            </Text>
            <Text style={s.meter}>
              {last?.club && fix ? Math.round(yards(last, fix)) : "—"}
              <Text style={s.caption}> yd</Text>
            </Text>
            <Text style={s.caption}>
              {fresh
                ? quality + "  ·  ±" + Math.ceil(fresh.accuracyMeters) + " m"
                : gps
                  ? "Finding GPS…"
                  : "Location off"}
            </Text>
            {quality === "Weak" && (
              <Text style={s.warn}>Wait for accuracy of 20 m or better.</Text>
            )}
            <Button
              primary={!gps}
              label={gps ? "Stop live GPS" : "Enable GPS"}
              action={() => {
                say("");
                setGps(!gps);
              }}
            />
          </View>
          <Text style={s.caption}>
            {last?.club
              ? "At the ball, tap the next club or finish."
              : "Tap your club before you swing."}
          </Text>
          <View style={s.row}>
            {clubs.length === 0 && (
              <Text style={s.caption}>Add a club to start tracking.</Text>
            )}
            {clubs.map((c) => (
              <Button
                club
                key={c.id}
                label={c.name}
                primary={last?.club?.id === c.id}
                action={() => tap(c)}
                disabled={!fix}
              />
            ))}
          </View>
          {manage}
          <View style={s.row}>
            <Button
              label="Undo"
              disabled={!marks.length && !undo}
              action={() => save(undo ?? marks.slice(0, -1), true)}
            />
            {last?.club && (
              <>
                <Button
                  label="Cancel shot"
                  action={() => save(cancelShot(marks))}
                />
                <Button
                  primary
                  label="Finish shot"
                  disabled={!fix}
                  action={() => tap(null)}
                />
              </>
            )}
          </View>
        </>
      )}
      <ShotHistory
        key={r.id + "-" + h + "-" + marks.length}
        marks={marks}
        clubs={clubs}
        walk={walk}
        save={save}
      />
      {r.finished && undo && (
        <Button label="Undo shot edit" action={() => save(undo, true)} />
      )}
      {r.finished && !clubs.length && manage}
      <View style={s.row}>
        <Text style={s.line}>Score {r.scores[h] ?? "—"}</Text>
        {!r.finished && (
          <>
            <Button
              label="−"
              disabled={
                !r.scores[h] ||
                (r.scores[h] > 1 && r.scores[h] <= minimum(r.details?.[h])) ||
                (r.scores[h] === 1 && !!r.details?.[h])
              }
              action={() => persist(setScore(r, (r.scores[h] ?? 0) - 1))}
            />
            <Button
              label="+"
              disabled={r.scores[h] === 99}
              action={() => persist(setScore(r, (r.scores[h] ?? 0) + 1))}
            />
          </>
        )}
      </View>
    </>
  );
}
