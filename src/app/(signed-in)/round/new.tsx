import React from "react";
import { router } from "expo-router";
import { CoursePicker } from "../../../components/rounds/RoundList";
import { Button } from "../../../components/shared/Button";
import { useGolf } from "../../../GolfProvider";
import { Text } from "react-native";
import { useStyles } from "../../../components/shared/styles";
import { setStepTracking } from "../../../profiles";
import { db } from "../../../activity";
import { Screen } from "../../../Screen";
export default function NewRound() {
  const { rounds, catalog } = useGolf();
  const { courses, failed, refresh } = catalog;
  const styles = useStyles();
  const [id, select] = React.useState<string>(courses[0]?.id);
  return (
    <Screen>
      <Button label="Cancel" action={() => router.dismissTo("/")} />
      {failed && (
        <>
          <Text style={styles.warn}>
            {courses.length
              ? "Showing saved courses. Couldn’t refresh the list."
              : "Connect to the internet to download courses for offline play."}
          </Text>
          <Button label="Retry" action={refresh} />
        </>
      )}
      {!courses.length && !failed && (
        <Text style={styles.caption}>Loading courses…</Text>
      )}
      {!!courses.length && (
        <CoursePicker
          courses={courses}
          course={courses.find((c) => c.id === id) ?? courses[0]}
          select={(c) => select(c.id)}
          start={(r, trackSteps) => {
            rounds.save(r);
            if (trackSteps) setStepTracking(db, r.id, true);
            router.replace({ pathname: "/round/[id]", params: { id: r.id } });
          }}
        />
      )}
    </Screen>
  );
}
