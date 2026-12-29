import React from "react";
import { ActivityIndicator, Modal, Text, View } from "react-native";
import { Profile } from "./components/account/Profile";
import { Button } from "./components/shared/Button";
import { useStyles } from "./components/shared/styles";
import { useBag } from "./useBag";
import { useRounds } from "./sync/useRounds";
const GolfContext = React.createContext<{
  rounds: ReturnType<typeof useRounds>;
  sync: ReturnType<typeof useBag>;
} | null>(null);
export function GolfProvider({
  owner,
  children,
}: React.PropsWithChildren<{ owner: string }>) {
  const rounds = useRounds(owner);
  const sync = useBag(owner);
  const s = useStyles();
  const ready = React.useRef(false);
  const failed = rounds.status === "failed" || sync.status === "failed";
  const busy = rounds.status !== "ready" || sync.status !== "ready";
  React.useEffect(() => {
    if (!busy) ready.current = true;
    if (failed) ready.current = false;
  }, [busy, failed]);
  if (failed) {
    return (
      <View style={{ padding: 20 }}>
        <Text style={s.warn}>
          Couldn’t confirm your account data. Check your connection and reload
          before making more changes.
        </Text>
        <Button label="Reload account" action={() => {
          void rounds.refresh();
          void sync.refresh();
        }} />
        <Profile />
      </View>
    );
  }
  if (busy && !ready.current) return <ActivityIndicator />;
  return (
    <GolfContext.Provider value={{ rounds, sync }}>
      {children}
      <Modal visible={busy} transparent onRequestClose={() => {}}>
        <View style={{ flex: 1, justifyContent: "center" }}>
          <ActivityIndicator />
        </View>
      </Modal>
    </GolfContext.Provider>
  );
}
export function useGolf() {
  const value = React.useContext(GolfContext);
  if (!value) throw Error("Golf routes require a signed-in account");
  return value;
}
