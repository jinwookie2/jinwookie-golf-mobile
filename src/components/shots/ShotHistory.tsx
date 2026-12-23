import React, { useState } from "react";
import { Alert, Text, View } from "react-native";
import { Button } from "../shared/Button";
import { useStyles } from "../shared/styles";
import { Trail } from "../walking/Trail";
import {
  estimate,
  walkMark,
  splitShot,
  recover,
  removeShot,
  yards,
  type Mark,
  type WalkPoint,
  type ShotClub,
} from "../../shots";

type Props = {
  marks: Mark[];
  clubs: ShotClub[];
  walk: WalkPoint[];
  save: (marks: Mark[]) => void;
};
const distance = (a: Mark, b: Mark) => Math.round(yards(a, b)) + " yd";
function Editor({
  marks,
  clubs,
  walk,
  save,
  index,
  close,
}: Props & { index: number; close: () => void }) {
  const s = useStyles();
  const a = marks[index],
    b = marks[index + 1],
    adding = index === -1;
  const points = adding
    ? walk
    : walk.filter((p) => p.at > Date.parse(a.at) && p.at < Date.parse(b.at));
  const [mode, choose] = useState<"club" | "walk" | "line">(
    adding ? "walk" : "club",
  );
  const [percent, setPercent] = useState(50);
  const [position, pick] = useState(adding ? 0 : Math.floor(points.length / 2));
  const [start, setStart] = useState<WalkPoint>();
  const [club, select] = useState<ShotClub>();
  const selected = points[position];
  const point =
    mode === "line"
      ? estimate(a, b, percent)
      : selected
        ? walkMark(selected)
        : undefined;
  function apply() {
    if (!club) return;
    try {
      const snapshot = { id: club.id, name: club.name };
      if (mode === "club")
        save(marks.map((m, i) => (i === index ? { ...m, club: snapshot } : m)));
      else if (adding && start && selected)
        save(recover(marks, start, selected, snapshot));
      else if (point) save(splitShot(marks, index, point, snapshot));
      close();
    } catch (e) {
      Alert.alert("Couldn’t save shot", (e as Error).message);
    }
  }
  return (
    <View style={s.hero}>
      <Text style={s.line}>
        {adding
          ? "Recover from this round’s walk"
          : a.club?.name + " · " + distance(a, b)}
      </Text>
      {!adding && (
        <View style={s.row}>
          <Button
            label="Change club"
            primary={mode === "club"}
            action={() => choose("club")}
          />
          <Button
            label="Insert missed shot"
            primary={mode !== "club"}
            action={() => choose(points.length ? "walk" : "line")}
          />
        </View>
      )}
      {mode !== "club" && (
        <>
          {!adding && !!points.length && (
            <Button
              label={
                mode === "walk"
                  ? "Estimate along shot line"
                  : "Use recorded walk"
              }
              action={() => choose(mode === "walk" ? "line" : "walk")}
            />
          )}
          {mode === "walk" && selected && (
            <>
              <Text style={s.caption}>
                {adding
                  ? start
                    ? "Choose where the ball landed"
                    : "Choose where you hit the shot"
                  : "Choose the missed shot location"}
              </Text>
              <Trail points={points} selected={position} onPick={pick} />
              <Text style={s.caption}>
                {new Date(selected.at).toLocaleTimeString()} · ±
                {Math.ceil(selected.accuracy)} m · {position + 1}/
                {points.length}
              </Text>
              <View style={s.row}>
                <Button
                  label="Earlier"
                  disabled={!position}
                  action={() => pick(position - 1)}
                />
                <Button
                  label="Later"
                  disabled={position >= points.length - 1}
                  action={() => pick(position + 1)}
                />
              </View>
              {adding && (
                <Button
                  label={start ? "Reset start" : "Set start"}
                  disabled={!start && position === points.length - 1}
                  action={() => {
                    if (start) setStart(undefined);
                    else {
                      setStart(selected);
                      pick(position + 1);
                    }
                  }}
                />
              )}
              {start && (
                <Text style={s.line}>
                  {new Date(start.at).toLocaleTimeString()} ·{" "}
                  {Math.round(yards(start, selected))} yd
                </Text>
              )}
            </>
          )}
          {mode === "line" && (
            <View style={s.row}>
              <Button
                label="− 5%"
                disabled={percent <= 5}
                action={() => setPercent(percent - 5)}
              />
              <Text style={s.line}>{percent}% along line</Text>
              <Button
                label="+ 5%"
                disabled={percent >= 95}
                action={() => setPercent(percent + 5)}
              />
            </View>
          )}
          {!adding && point && (
            <Text style={s.line}>
              {a.club?.name} · {distance(a, point)} / {club?.name ?? "Missed"} ·{" "}
              {distance(point, b)}
            </Text>
          )}
          <Text style={s.caption}>
            Recovered distances are estimates. Your score stays the same.
          </Text>
        </>
      )}
      <Text style={s.kicker}>
        {clubs.length ? "SELECT CLUB" : "ADD A CLUB IN MY BAG FIRST"}
      </Text>
      <View style={s.row}>
        {clubs.map((c) => (
          <Button
            key={c.id}
            label={c.name}
            primary={club?.id === c.id}
            action={() => select(c)}
          />
        ))}
      </View>
      <View style={s.row}>
        <Button label="Cancel" action={close} />
        <Button
          label="Save shot"
          primary
          disabled={
            !club ||
            (adding && (!start || !selected || selected.at <= start.at))
          }
          action={apply}
        />
      </View>
      {!adding && (
        <Button
          label="Remove shot"
          action={() =>
            Alert.alert(
              "Remove this shot?",
              "Scores and other shots stay unchanged.",
              [
                { text: "Cancel" },
                {
                  text: "Remove",
                  style: "destructive",
                  onPress: () => {
                    save(removeShot(marks, index));
                    close();
                  },
                },
              ],
            )
          }
        />
      )}
    </View>
  );
}
export function ShotHistory(props: Props) {
  const s = useStyles();
  const [editing, edit] = useState<number>();
  const { marks, walk } = props;
  const last = marks.at(-1);
  const candidates = last?.club
    ? walk.filter((p) => p.at > Date.parse(last.at))
    : [];
  const [end, pickEnd] = useState<number>();
  const landing = end === undefined ? undefined : candidates[end];
  if (editing !== undefined)
    return <Editor {...props} index={editing} close={() => edit(undefined)} />;
  const completed = marks.flatMap((m, i) =>
    m.club && marks[i + 1] ? [i] : [],
  );
  return (
    <>
      <Text style={s.kicker}>SHOT HISTORY · {completed.length}</Text>
      {completed.map((i, n) => {
        const a = marks[i],
          b = marks[i + 1];
        return (
          <Button
            key={i}
            label={`${n + 1}. ${a.club?.name} · ${distance(a, b)}${a.estimated || b.estimated ? " · Estimated" : ""}   ›`}
            action={() => edit(i)}
          />
        );
      })}
      {completed.length > 0 && (
        <Text style={s.caption}>
          Tap a shot to edit it or insert a missed shot.
        </Text>
      )}
      {last?.club &&
        candidates.length > 0 &&
        (landing ? (
          <View style={s.hero}>
            <Text style={s.line}>
              {last.club.name} · {distance(last, walkMark(landing))} · Estimated
            </Text>
            <Text style={s.caption}>
              Choose the landing point ·{" "}
              {new Date(landing.at).toLocaleTimeString()}
            </Text>
            <Trail points={candidates} selected={end} onPick={pickEnd} />
            <View style={s.row}>
              <Button label="Cancel" action={() => pickEnd(undefined)} />
              <Button
                primary
                label="Save endpoint"
                action={() => props.save([...marks, walkMark(landing)])}
              />
            </View>
          </View>
        ) : (
          <Button label="Finish from walk" action={() => pickEnd(0)} />
        ))}
      {walk.length >= 2 && (
        <Button label="Recover from walk" action={() => edit(-1)} />
      )}
    </>
  );
}
