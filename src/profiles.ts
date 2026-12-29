import type { SQLiteDatabase } from "expo-sqlite";

export function prepareRounds(db: SQLiteDatabase) {
  db.execSync(`CREATE TABLE IF NOT EXISTS round_links(
    owner TEXT NOT NULL, id TEXT NOT NULL, remote TEXT NOT NULL,
    state TEXT NOT NULL, PRIMARY KEY(owner,id), UNIQUE(owner,remote)
  )`);
}

// Older installs used phone-specific IDs for walks.
export function activityIds(db: SQLiteDatabase, owner: string) {
  const rows = db.getAllSync<{ remote: string; id: string }>(
    "SELECT remote,id FROM round_links WHERE owner=?", owner,
  );
  return new Map(rows.map(({ remote, id }) => [remote, id]));
}

export function deleteActivity(db: SQLiteDatabase, owner: string, id: string) {
  db.withTransactionSync(() => {
    db.runSync("DELETE FROM round_links WHERE owner=? AND id=?", owner, id);
    db.runSync("DELETE FROM walk WHERE id=?", id);
  });
}
