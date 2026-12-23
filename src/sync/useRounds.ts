import { scheduler } from "./scheduler";
import { useAuth } from "@clerk/expo";
import { randomUUID } from "expo-crypto";
import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { db } from "../activity";
import courses from "../courses.json";
import { deleteRound, readRounds, saveRound } from "../profiles";
import type { Round } from "../round";
import { client } from "./client";
import {
  pendingIds,
  resolve,
  syncRounds,
  type Conflict,
  type Result,
} from "./rounds";

const initial: Result = { offline: false, conflicts: [], restored: false };

export function useRounds(owner: string) {
  const { getToken } = useAuth();
  const token = useRef(getToken);
  token.current = getToken;
  const [list, setList] = useState(() => readRounds(db, owner));
  const [result, setResult] = useState(initial);
  const [pending, setPending] = useState(true);
  const schedule = useRef<ReturnType<typeof scheduler> | null>(null);
  const reload = () => setList(readRounds(db, owner));
  // Only a user-initiated refresh should show the pull-down spinner.
  const [refreshing, setRefreshing] = useState(false);
  function refresh() {
    if (!schedule.current) return;
    setRefreshing(true);
    schedule.current.refresh();
  }
  function save(round: Round) {
    saveRound(db, owner, round);
    reload();
    schedule.current?.edit(round.id);
  }
  function remove(id: string) {
    deleteRound(db, owner, id);
    reload();
    schedule.current?.edit(id);
  }
  function choose(conflict: Conflict, phone: boolean) {
    if (!phone && !conflict.cloud) remove(conflict.id);
    else {
      resolve(db, owner, conflict, phone);
      reload();
      schedule.current?.edit(conflict.id);
    }
    setResult((previous) => ({
      ...previous,
      conflicts: previous.conflicts.filter((c) => c.id !== conflict.id),
    }));
  }
  useEffect(() => {
    const queue = scheduler(
      (signal, id) =>
        syncRounds(
          {
            db,
            owner,
            courses,
            uuid: randomUUID,
            signal,
            changed: reload,
            api: client(owner, () => token.current(), signal),
          },
          id,
        ),
      (next, busy) => {
        setResult(next);
        setPending(busy);
        if (!busy) setRefreshing(false);
      },
      () => pendingIds(db, owner),
    );
    schedule.current = queue;
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") queue.refresh();
    });
    queue.refresh();
    return () => {
      queue.stop();
      schedule.current = null;
      sub.remove();
    };
  }, [owner]);
  return { list, save, remove, refresh, refreshing, pending, choose, ...result };
}
