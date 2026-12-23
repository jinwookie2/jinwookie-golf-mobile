import React from "react";
import { View, Text, Alert } from "react-native";
import { styles as s } from "../shared/styles";
import { Button } from "../shared/Button";
import courses from "../../courses.json";
import { startRound, type Round } from "../../round";
import { date } from "./date";
type Course = (typeof courses)[number];
export function RoundList({
  course,
  select,
  list,
  start,
  resume,
  remove,
}: {
  course: Course;
  select: (course: Course) => void;
  list: Round[];
  start: (r: Round) => void;
  resume: (r: Round) => void;
  remove: (id: string) => void;
}) {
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
            start(startRound(course.name, t));
          }}
        />
      ))}
      <Text style={s.title}>On this phone</Text>
      {!list.length && (
        <Text style={s.caption}>
          Rounds, shots and walks stay on this device.
        </Text>
      )}
      {list.map((r) => (
        <View key={r.id} style={s.row}>
          <Button
            label={
              date(r.id) +
              " · " +
              r.course.split(" ")[0] +
              (r.finished ? " · Review" : " · Resume")
            }
            action={() => {
              resume(r);
            }}
          />
          <Button
            label="Delete"
            action={() =>
              Alert.alert(
                "Delete local round?",
                r.course + " including shots and route.",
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
      ))}
    </>
  );
}
