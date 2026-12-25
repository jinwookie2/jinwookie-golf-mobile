import type { SQLiteDatabase } from "expo-sqlite";
import type { Round } from "./round";
import { playedOn } from "./sync/snapshot.ts";

export function prepareRounds(db: SQLiteDatabase) {
  db.execSync(
    "CREATE TABLE IF NOT EXISTS rounds(id TEXT PRIMARY KEY, body TEXT NOT NULL, owner TEXT NOT NULL DEFAULT '')",
  );
  db.execSync(`CREATE TABLE IF NOT EXISTS round_links(
    owner TEXT NOT NULL, id TEXT NOT NULL, remote TEXT NOT NULL,
    state TEXT NOT NULL, PRIMARY KEY(owner,id), UNIQUE(owner,remote)
  )`);
  db.execSync("CREATE TABLE IF NOT EXISTS round_steps(id TEXT PRIMARY KEY, steps INTEGER NOT NULL DEFAULT 0)");
  if (!db.getAllSync<{ name: string }>("PRAGMA table_info(round_steps)")
    .some((column) => column.name === "enabled")) {
    db.execSync("ALTER TABLE round_steps ADD COLUMN enabled INTEGER NOT NULL DEFAULT 1");
  }
  // Preserve pre-login rounds as guest data without assigning them to the first login.
  if (
    !db
      .getAllSync<{ name: string }>("PRAGMA table_info(rounds)")
      .some((column) => column.name === "owner")
  ) {
    db.execSync("ALTER TABLE rounds ADD COLUMN owner TEXT NOT NULL DEFAULT ''");
  }
}

function requireOwner(owner: string) {
  if (!owner?.trim()) throw Error("Sign in to access rounds.");
}

export function readRounds(db: SQLiteDatabase, owner: string) {
  requireOwner(owner);
  return db
    .getAllSync<{ body: string }>(
      "SELECT body FROM rounds WHERE owner=? ORDER BY id DESC",
      owner,
    )
    .map((row) => JSON.parse(row.body) as Round)
    .sort((a, b) => playedOn(b).localeCompare(playedOn(a)));
}

export function saveRound(db: SQLiteDatabase, owner: string, round: Round) {
  requireOwner(owner);
  const result = db.runSync(
    "INSERT INTO rounds(id,body,owner) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET body=excluded.body WHERE rounds.owner=excluded.owner",
    round.id,
    JSON.stringify(round),
    owner,
  );
  if (!result.changes) throw Error("This round belongs to another profile.");
}

export function deleteRound(db: SQLiteDatabase, owner: string, id: string) {
  requireOwner(owner);
  db.withTransactionSync(() => {
    if (
      !db.runSync("DELETE FROM rounds WHERE id=? AND owner=?", id, owner)
        .changes
    )
      throw Error("Round not found.");
    db.runSync("DELETE FROM round_steps WHERE id=?", id);
    db.runSync("DELETE FROM walk WHERE id=?", id);
  });
}

export function setStepTracking(db: SQLiteDatabase, id: string, enabled: boolean) {
  db.runSync(
    "INSERT INTO round_steps(id, enabled) VALUES(?, ?) ON CONFLICT(id) DO UPDATE SET enabled=excluded.enabled",
    id,
    Number(enabled),
  );
}
