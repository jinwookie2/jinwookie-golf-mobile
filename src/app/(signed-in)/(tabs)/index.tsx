import { router } from "expo-router";
import { Text } from "react-native";
import { useGolf } from "../../../GolfProvider";
import { Screen } from "../../../Screen";
import { Button } from "../../../components/shared/Button";
import { useStyles } from "../../../components/shared/styles";
import { RoundSync } from "../../../components/rounds/RoundSync";
export default function Home() {
  const { rounds, sync } = useGolf();
  const active = rounds.list.find((r) => !r.finished);
  const s = useStyles();
  return (
    <Screen>
      <Text style={s.title}>Play golf</Text>
      {active && (
        <Button
          primary
          label={`Resume ${active.course} · Hole ${active.hole}`}
          action={() =>
            router.push({ pathname: "/round/[id]", params: { id: active.id } })
          }
        />
      )}
      <Button
        primary={!active}
        label="New round"
        action={() => router.push("/round/new")}
      />
      <Button
        label={
          sync.status === "conflict" ? "My Bag · Choose version" : "My Bag"
        }
        action={() => router.push("/bag")}
      />
      <RoundSync sync={rounds} />
    </Screen>
  );
}
