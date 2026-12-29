import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

type Request<T> = (signal: AbortSignal, previous: T) => Promise<T>;

// Only publish acknowledged responses. A failed write requires a fresh read.
export function useOnlineData<T>(initial: T, load: Request<T>) {
  const [data, setData] = useState(initial);
  const [status, setStatus] = useState<"loading" | "ready" | "saving" | "failed">("loading");
  const current = useRef(data);
  const reader = useRef(load);
  reader.current = load;
  const active = useRef<AbortController | null>(null);
  const mounted = useRef(false);

  const confirmed = useRef(false);
  const run = useCallback(async (write?: Request<T>) => {
    if (!mounted.current || active.current || (write && !confirmed.current)) return false;
    const controller = new AbortController();
    active.current = controller;
    setStatus(write ? "saving" : "loading");
    confirmed.current = false;
    let timer: ReturnType<typeof setTimeout>;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(Error("Request timed out"));
      }, 30000);
    });
    try {
      const next = await Promise.race([
        (write ?? reader.current)(controller.signal, current.current),
        timeout,
      ]);
      if (controller.signal.aborted) throw Error("Request cancelled");
      confirmed.current = true;
      current.current = next;
      setData(next);
      setStatus("ready");
      return true;
    } catch {
      controller.abort();
      if (active.current === controller) setStatus("failed");
      return false;
    } finally {
      clearTimeout(timer!);
      if (active.current === controller) active.current = null;
    }
  }, []);
  const refresh = useCallback(() => run(), [run]);
  useEffect(() => {
    mounted.current = true;
    void refresh();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") void refresh();
    });
    return () => {
      mounted.current = false;
      active.current?.abort();
      active.current = null;
      sub.remove();
    };
  }, [refresh]);
  return { data, status, refresh, run };
}
