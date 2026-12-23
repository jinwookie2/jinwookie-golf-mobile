import React from "react";
import { usePathname } from "expo-router";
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
  const sync = useBag(owner, usePathname() === "/bag");
  return (
    <GolfContext.Provider value={{ rounds, sync }}>
      {children}
    </GolfContext.Provider>
  );
}
export function useGolf() {
  const value = React.useContext(GolfContext);
  if (!value) throw Error("Golf routes require a signed-in account");
  return value;
}
