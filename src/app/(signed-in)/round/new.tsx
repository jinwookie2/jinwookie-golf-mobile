import React from "react";
import { router } from "expo-router";
import { CoursePicker } from "../../../components/rounds/RoundList";
import { Button } from "../../../components/shared/Button";
import { useGolf } from "../../../GolfProvider";
import { useCourses } from "../../../sync/useCourses";
import { Screen } from "../../../Screen";
export default function NewRound() {
  const { rounds } = useGolf();
  const courses = useCourses();
  const [id, select] = React.useState(courses[0].id);
  return (
    <Screen>
      <Button label="Cancel" action={() => router.dismissTo("/")} />
      <CoursePicker
        courses={courses}
        course={courses.find((c) => c.id === id) ?? courses[0]}
        select={(c) => select(c.id)}
        start={(r) => {
          rounds.save(r);
          router.replace({ pathname: "/round/[id]", params: { id: r.id } });
        }}
      />
    </Screen>
  );
}
