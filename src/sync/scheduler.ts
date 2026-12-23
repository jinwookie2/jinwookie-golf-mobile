import type { Result } from "./rounds";

// A round's SQLite row always contains its newest edit. Keep only IDs here,
// never one copy per tap. Unacknowledged writes survive in round_links.
export function scheduler(
  run: (signal: AbortSignal, id?: string) => Promise<Result>,
  update: (result: Result, pending: boolean) => void,
  pendingIds: () => string[],
) {
  const waiting = new Set<string>();
  const failed = new Set<string>();
  let refreshing = false,
    closed = false;
  let current: { id?: string; controller: AbortController } | undefined;
  let retry: ReturnType<typeof setTimeout> | undefined;
  let state: Result = { offline: false, conflicts: [], restored: false };
  function drain() {
    if (closed || current) return;
    const id = waiting.values().next().value;
    if (id !== undefined) waiting.delete(id);
    else if (refreshing) refreshing = false;
    else {
      update(state, false);
      if (failed.size && !retry)
        retry = setTimeout(() => {
          retry = undefined;
          for (const key of failed) waiting.add(key);
          drain();
        }, 30000);
      return;
    }
    const controller = new AbortController();
    current = { id, controller };
    update(state, true);
    void run(controller.signal, id)
      .catch(() => ({ offline: true, conflicts: [], restored: false }))
      .then((next) => {
        if (closed || controller.signal.aborted) return;
        current = undefined;
        if (id === undefined) {
          failed.clear();
          if (next.offline) for (const key of pendingIds()) failed.add(key);
          state =
            next.offline && next.conflicts.length === 0
              ? { ...state, offline: true }
              : next;
        } else {
          if (next.offline) failed.add(id);
          else failed.delete(id);
          state = {
            offline: failed.size > 0,
            restored: state.restored || next.restored,
            conflicts: [
              ...state.conflicts.filter((c) => c.id !== id),
              ...next.conflicts,
            ],
          };
        }
        drain();
      });
  }
  return {
    edit(id: string) {
      if (closed) return;
      // An index request must never hold up play. A cancelled download can
      // resume on the next foreground or manual refresh.
      if (current && current.id === undefined) {
        current.controller.abort();
        current = undefined;
      }
      waiting.add(id);
      drain();
    },
    refresh() {
      if (closed || (current && current.id === undefined)) return;
      for (const key of pendingIds()) waiting.add(key);
      refreshing = true;
      drain();
    },
    stop() {
      closed = true;
      current?.controller.abort();
      clearTimeout(retry);
    },
  };
}
