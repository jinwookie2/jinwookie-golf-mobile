import { useAuth } from "@clerk/expo";
import { randomUUID } from "expo-crypto";
import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { db, steps } from "../activity";
import courses from "../courses.json";
import { deleteRound, readRounds, saveRound } from "../profiles";
import type { Round } from "../round";
import { client } from "./client";
import { resolve, syncRounds, type Conflict, type Result } from "./rounds";

const initial: Result = { offline: false, conflicts: [], restored: false };

export function useRounds(owner: string) {
  const { getToken } = useAuth();
  const token = useRef(getToken);
  token.current = getToken;
  const [list, setList] = useState(() => readRounds(db, owner));
  const [result, setResult] = useState(initial);
  const [pending, setPending] = useState(true);
  const schedule = useRef(() => {});
  const reload = () => setList(readRounds(db, owner));
  const refresh = () => schedule.current();
  function save(round: Round) {
    saveRound(db, owner, round);
    reload();
    refresh();
  }
  function remove(id: string) {
    deleteRound(db, owner, id);
    steps.remove(id);
    reload();
    refresh();
  }
  function choose(conflict: Conflict, phone: boolean) {
    if (!phone && !conflict.cloud) remove(conflict.id);
    else {
      resolve(db, owner, conflict, phone);
      reload();
      refresh();
    }
    setResult((previous) => ({
      ...previous,
      conflicts: previous.conflicts.filter((c) => c.id !== conflict.id),
    }));
  }
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let running = false,
      queued = false;
    const controller = new AbortController();
    const { signal } = controller;
    const api = client(owner, () => token.current(), signal);
    function queue() {
      if (signal.aborted) return;
      setPending(true);
      clearTimeout(timer);
      if (running) {
        queued = true;
        return;
      }
      timer = setTimeout(run, 600);
    }
    async function run() {
      if (signal.aborted) return;
      running = true;
      let next: Result;
      try {
        next = await syncRounds({
          db,
          owner,
          courses,
          uuid: randomUUID,
          api,
          signal,
          changed: reload,
        });
      } catch {
        next = { ...initial, offline: true };
      }
      if (signal.aborted) return;
      running = false;
      if (queued) {
        queued = false;
        queue();
        return;
      }
      setResult(next);
      setPending(false);
      if (next.offline) timer = setTimeout(queue, 30000);
    }
    schedule.current = queue;
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") queue();
    });
    queue();
    return () => {
      controller.abort();
      clearTimeout(timer);
      sub.remove();
    };
  }, [owner]);
  return { list, save, remove, refresh, pending, choose, ...result };
}
