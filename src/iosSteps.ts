import type { SQLiteDatabase } from "expo-sqlite";

// Query Core Motion over each recording interval. A JS timer cannot count
// steps while iOS suspends the app, and repeated queries overlap.
export function iosSteps(
  db: SQLiteDatabase,
  query: (from: Date, to: Date) => Promise<{ steps: number }>,
  now = Date.now,
) {
  db.execSync(
    "CREATE TABLE IF NOT EXISTS motion_totals(id TEXT PRIMARY KEY, total INTEGER NOT NULL)",
  );
  const total = (id: string) =>
    db.getFirstSync<{ total: number }>(
      "SELECT total FROM motion_totals WHERE id=?",
      id,
    )?.total ?? 0;
  type Interval = { id: string; from: number; base: number; latest: number };
  let active: Interval | undefined;
  async function sample(interval: Interval, end: number) {
    if (end <= interval.from) return;
    try {
      const result = await query(new Date(interval.from), new Date(end));
      if (active !== interval || end < interval.latest) return;
      interval.latest = end;
      db.runSync(
        "UPDATE motion_totals SET total=? WHERE id=?",
        interval.base + result.steps,
        interval.id,
      );
    } catch {
      // Keep the last successful sample if motion access is interrupted.
    }
  }
  return {
    start(id: string) {
      db.runSync(
        "INSERT OR IGNORE INTO motion_totals(id,total) VALUES(?,0)",
        id,
      );
      active = { id, from: now(), base: total(id), latest: 0 };
      return true;
    },
    async count(id: string) {
      if (active?.id === id) await sample(active, now());
      return total(id);
    },
    async stop() {
      const interval = active;
      if (!interval) return;
      const end = now();
      await sample(interval, end);
      if (active === interval) active = undefined;
    },
    remove(id: string) {
      if (active?.id === id) active = undefined;
      db.runSync("DELETE FROM motion_totals WHERE id=?", id);
    },
  };
}
