import { useEffect } from "react";
import { router } from "expo-router";
import { Bag } from "../../components/bag/Bag";
import { useGolf } from "../../GolfProvider";
import { Screen } from "../../Screen";
export default function BagPage() {
  const { sync } = useGolf();
  const { setEditing } = sync;
  useEffect(() => () => setEditing(false), [setEditing]);
  return (
    <Screen>
      <Bag
        sync={sync}
        close={() => (router.canGoBack() ? router.back() : router.replace("/"))}
      />
    </Screen>
  );
}
