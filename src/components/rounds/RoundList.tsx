import React from "react";
import { View, Text, Alert } from "react-native";
import { useStyles } from "../shared/styles";
import { Button } from "../shared/Button";
import type { Course } from "../../sync/snapshot";
import { summary, startRound, type Round } from "../../round";
import { date } from "./date";

export function CoursePicker({
  courses,
  course,
  select,
  start,
}: {
  courses: Course[];
  course: Course;
  select: (course: Course) => void;
  start: (r: Round) => void;
}) {
  const s = useStyles();
  return (
    <>
      <Text style={s.kicker}>BERGEN COUNTY / NJ</Text>
      <Text style={s.title}>Play a round</Text>
      {courses.map((c) => (
        <Button
          key={c.id}
          label={c.name}
          primary={c.id === course.id}
          action={() => select(c)}
        />
      ))}
      <Text style={s.caption}>Start from a tee</Text>
      {course.tees.map((t) => (
        <Button
          key={t.color}
          label={
            t.color.toUpperCase() +
            "   ·   " +
            t.yards.reduce((a, b) => a + b, 0) +
            " yd"
          }
          action={() => {
            start({ ...startRound(course.name, t), courseId: course.id });
          }}
        />
      ))}
    </>
  );
}
export function RoundList({
  list,
  resume,
  remove,
}: {
  list: Round[];
  resume: (r: Round) => void;
  remove: (id: string) => void;
}) {
  const s = useStyles();
  return (
    <>
      {" "}
      <Text style={s.title}>Round history</Text>
      {!list.length && (
        <Text style={s.caption}>
          Rounds and shots sync to your account. Walks stay on this phone.
        </Text>
      )}
      {list.map((r) => {
        const totals = summary(r);
        const shots = Object.values(r.marks).reduce(
          (sum, ms) => sum + ms.filter((m, i) => m.club && ms[i + 1]).length,
          0,
        );
        return (
          <View key={r.id} style={s.hero}>
            <Text style={s.kicker}>
              {date(r)} · {r.tee.color.toUpperCase()} ·{" "}
              {r.finished ? "FINISHED" : "IN PROGRESS"}
            </Text>
            <Text style={s.line}>{r.course}</Text>
            <Text style={s.caption}>
              {totals.played}/{r.tee.pars.length} scored · {totals.strokes}{" "}
              strokes · {totals.delta}
            </Text>
            <Text style={s.caption}>
              {shots} tracked shots · {totals.stat("putts").total ?? "—"} putts
            </Text>
            <View style={s.row}>
              <Button
                label={r.finished ? "Review" : "Resume"}
                primary
                action={() => {
                  resume(r);
                }}
              />
              <Button
                label="Delete"
                action={() =>
                  Alert.alert(
                    "Delete round everywhere?",
                    r.course +
                      " will be removed from your account and this phone, including its local walk.",
                    [
                      { text: "Keep" },
                      {
                        text: "Delete",
                        onPress: () => {
                          remove(r.id);
                        },
                      },
                    ],
                  )
                }
              />
            </View>
          </View>
        );
      })}
    </>
  );
}
