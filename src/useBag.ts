import { useAuth } from "@clerk/expo";
import { randomUUID } from "expo-crypto";
import { useState, useEffect, useRef } from "react";
import { AppState } from "react-native";
import { db } from "./activity";
import { baseline, remember, readBag, saveBag, type Club } from "./bag";
import { bagRequest } from "./bagSync";
import { reconcile, type Snapshot } from "./bag";

type Status = "syncing" | "saved" | "offline" | "conflict";
export function useBag(owner: string, open: boolean) {
  const { getToken } = useAuth();
  const [clubs, setClubs] = useState(() => readBag(db, owner, randomUUID));
  const [status, setStatus] = useState<Status>("syncing");
  const [remote, setRemote] = useState<Snapshot>(null);
  const [attempt, retry] = useState(0);
  const [editing, setEditing] = useState(false);
  const revision = useRef(0);
  const token = useRef(getToken);
  token.current = getToken;
  function refresh() {
    retry((n) => n + 1);
  }
  function update(next: Club[]) {
    saveBag(db, owner, next);
    revision.current++;
    setClubs(next);
    setStatus("syncing");
    refresh();
  }
  function resolve(phone: boolean) {
    if (status !== "conflict") return;
    try {
      db.withTransactionSync(() => {
        remember(db, owner, phone ? remote : (remote ?? []));
        if (!phone) saveBag(db, owner, remote ?? []);
      });
      revision.current++;
      if (!phone) setClubs(remote ?? []);
      setStatus("syncing");
      refresh();
    } catch {
      setStatus("offline");
    }
  }
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (editing) return;
    const controller = new AbortController();
    const current = revision.current;
    let disposed = false;
    let timer: ReturnType<typeof setTimeout>;
    const stale = () => disposed || current !== revision.current;
    async function sync() {
      setStatus("syncing");
      const timeout = setTimeout(() => controller.abort(), 15000);
      try {
        const request = (write?: { clubs: Club[]; expected: Snapshot }) =>
          bagRequest(owner, token.current, controller.signal, write);
        const cloud = await request();
        if (stale()) return;
        const action = reconcile(clubs, baseline(db, owner), cloud);
        if (action === "conflict") {
          setRemote(cloud);
          setStatus("conflict");
          return;
        }
        if (action === "upload") {
          await request({ clubs, expected: cloud });
          if (stale()) return;
          remember(db, owner, clubs);
        } else {
          db.withTransactionSync(() => {
            if (action === "download" && cloud) saveBag(db, owner, cloud);
            remember(db, owner, cloud);
          });
          if (action === "download" && cloud) setClubs(cloud);
        }
        setStatus("saved");
      } catch {
        if (!stale()) {
          setStatus("offline");
          timer = setTimeout(refresh, 30000);
        }
      } finally {
        clearTimeout(timeout);
      }
    }
    timer = setTimeout(sync, 400);
    return () => {
      disposed = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [owner, attempt, open, editing, clubs]);
  return { clubs, status, update, refresh, resolve, remote, setEditing };
}
