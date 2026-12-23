import { useCourses } from "./sync/useCourses";
import React from "react";
import { usePathname } from "expo-router";
import { useBag } from "./useBag";
import { useRounds } from "./sync/useRounds";
const GolfContext = React.createContext<{
  catalog: ReturnType<typeof useCourses>;
  rounds: ReturnType<typeof useRounds>;
  sync: ReturnType<typeof useBag>;
} | null>(null);
export function GolfProvider({
  owner,
  children,
}: React.PropsWithChildren<{ owner: string }>) {
  const catalog = useCourses();
  const rounds = useRounds(owner);
  const sync = useBag(owner, usePathname() === "/bag");
  return (
    <GolfContext.Provider value={{ rounds, sync, catalog }}>
      {children}
    </GolfContext.Provider>
  );
}
export function useGolf() {
  const value = React.useContext(GolfContext);
  if (!value) throw Error("Golf routes require a signed-in account");
  return value;
}
