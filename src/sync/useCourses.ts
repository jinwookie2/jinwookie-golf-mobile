import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { db } from "../activity";
import { fetchCatalog, readCatalog } from "./catalog";

function cached() {
  const row = db.getFirstSync<{ value: string }>(
    "SELECT value FROM preferences WHERE key='courses'",
  );
  return readCatalog(row?.value);
}

export function useCourses() {
  const [catalog, update] = useState(cached);
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  function refresh() {
    setFailed(false);
    retry((n) => n + 1);
  }

  useEffect(() => {
    const age = Date.now() - catalog.at;
    const remaining = 86400000 - age;
    if (age >= 0 && remaining > 0) {
      const timer = setTimeout(refresh, remaining);
      return () => clearTimeout(timer);
    }

    let disposed = false;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    void fetchCatalog(controller.signal)
      .then((next) => {
        if (disposed) return;
        db.runSync(
          "INSERT OR REPLACE INTO preferences(key,value) VALUES('courses',?)",
          JSON.stringify(next),
        );
        update(next);
      })
      .catch(() => {
        if (!disposed) setFailed(true);
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      disposed = true;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [catalog.at, attempt]);

  useEffect(() => {
    if (!failed) return;
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    return () => sub.remove();
  }, [failed]);

  return { courses: catalog.courses, failed, refresh };
}
