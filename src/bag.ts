import type { SQLiteDatabase } from "expo-sqlite";

export type Club = {
  id: string;
  name: string;
  carry: number | null;
  loft: number | null;
};

function prepare(db: SQLiteDatabase, owner: string) {
  if (!owner?.trim()) throw Error("Sign in to access your bag.");
  db.execSync(
    "CREATE TABLE IF NOT EXISTS bags(owner TEXT PRIMARY KEY, clubs TEXT NOT NULL)",
  );
}

export function readBag(
  db: SQLiteDatabase,
  owner: string,
  uuid: () => string,
): Club[] {
  prepare(db, owner);
  const saved = db.getFirstSync<{ clubs: string }>(
    "SELECT clubs FROM bags WHERE owner=?",
    owner,
  );
  if (saved) return JSON.parse(saved.clubs);
  const clubs = "DR 3W 5W 4H 5i 6i 7i 8i 9i PW GW SW LW"
    .split(" ")
    .map((name) => ({ id: uuid(), name, carry: null, loft: null }));
  saveBag(db, owner, clubs);
  return clubs;
}

export function saveBag(db: SQLiteDatabase, owner: string, clubs: Club[]) {
  prepare(db, owner);
  db.runSync(
    "INSERT INTO bags(owner,clubs) VALUES(?,?) ON CONFLICT(owner) DO UPDATE SET clubs=excluded.clubs",
    owner,
    JSON.stringify(clubs),
  );
}

export function parseClub(
  clubs: Club[],
  id: string,
  label: string,
  yards: string,
  degrees: string,
): Club {
  const name = label.trim();
  if (!name || name.length > 40 || /[\x00-\x1f]/.test(name))
    throw Error("Enter a club name up to 40 characters.");
  if (
    clubs.some(
      (c) => c.id !== id && c.name.toLowerCase() === name.toLowerCase(),
    )
  )
    throw Error("That club is already in your bag.");
  const carry = yards.trim() ? Number(yards) : null;
  const loft = degrees.trim() ? Number(degrees.replace(",", ".")) : null;
  if (carry !== null && (!Number.isInteger(carry) || carry < 1 || carry > 600))
    throw Error("Carry must be 1–600 whole yards.");
  if (loft !== null && (!Number.isFinite(loft) || loft < 0 || loft > 90))
    throw Error("Loft must be 0–90 degrees.");
  return { id, name, carry, loft };
}
