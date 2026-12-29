import { useAuth } from "@clerk/expo";
import { randomUUID } from "expo-crypto";
import { db } from "../activity";
import { newRoundId } from "../golf";
import { activityIds, deleteActivity } from "../profiles";
import type { Round } from "../round";
import { client } from "./client";
import { history, saveEntry, sortedRounds, type Entry } from "./rounds";
import { playedOn } from "./snapshot";
import { useOnlineData } from "./useOnlineData";

export function useRounds(owner: string) {
  const { getToken } = useAuth();
  const api = (signal: AbortSignal) => client(owner, () => getToken(), signal);
  const { data, status, refresh, run } = useOnlineData<Entry[]>([], (signal, previous) =>
    history(api(signal), previous, activityIds(db, owner)),
  );

  async function create(round: Round) {
    const id = newRoundId(randomUUID);
    const next = { ...round, playedOn: playedOn(round), id };
    const ok = await run(async (signal, entries) => [
      await saveEntry(api(signal), next),
      ...entries,
    ]);
    return ok ? id : null;
  }

  function save(round: Round) {
    return run(async (signal, entries) => {
      const old = entries.find((item) => item.round.id === round.id);
      if (!old) throw Error("Round missing");
      const saved = await saveEntry(api(signal), round, old);
      return entries.map((item) => item === old ? saved : item);
    });
  }

  function remove(id: string) {
    return run(async (signal, entries) => {
      const old = entries.find((item) => item.round.id === id);
      if (!old) throw Error("Round missing");
      await api(signal).remove(old.remote, old.version);
      deleteActivity(db, owner, id);
      return entries.filter((item) => item !== old);
    });
  }

  return { list: sortedRounds(data), create, save, remove, refresh, status,
    refreshing: status === "loading" };
}
