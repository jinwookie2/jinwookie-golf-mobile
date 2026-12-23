import { router } from "expo-router";
import { useGolf } from "../../../GolfProvider";
import { Screen } from "../../../Screen";
import { RoundSync } from "../../../components/rounds/RoundSync";
import { RoundList } from "../../../components/rounds/RoundList";
export default function Rounds() {
  const { rounds } = useGolf();
  return (
    <Screen>
      <RoundSync sync={rounds} />
      <RoundList
        list={rounds.list}
        remove={rounds.remove}
        resume={(r) =>
          router.push({ pathname: "/round/[id]", params: { id: r.id } })
        }
      />
    </Screen>
  );
}
