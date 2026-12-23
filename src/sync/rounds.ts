import type { SQLiteDatabase } from "expo-sqlite";
import type { Round } from "../round";
import { readRounds, saveRound } from "../profiles.ts";
import { type RoundClient, Stale } from "./client.ts";
import {
  playedOn,
  decode,
  encode,
  equal,
  type Course,
  type Snapshot,
  type Data,
} from "./snapshot.ts";

type Link = { id: string; remote: string; base: Snapshot | null; sent?: Data };
export type Conflict = { id: string; cloud: Snapshot | null };
export type Result = {
  conflicts: Conflict[];
  offline: boolean;
  restored: boolean;
};
type Context = {
  db: SQLiteDatabase;
  owner: string;
  courses: Course[];
  uuid: () => string;
  api: RoundClient;
  signal: AbortSignal;
  changed: (id: string) => void;
};

// Keep local timestamp IDs stable because they also key walks and step counters.
// Use a time-ordered UUID for cloud history, persisted before the first PUT.
function remoteId(uuid: () => string) {
  const time = Date.now().toString(16).padStart(12, "0");
  return time.slice(0, 8) + "-" + time.slice(8) + "-7" + uuid().slice(15);
}
function links(db: SQLiteDatabase, owner: string, id?: string) {
  return db
    .getAllSync<{ id: string; remote: string; state: string }>(
      "SELECT id,remote,state FROM round_links WHERE owner=?" +
        (id === undefined ? "" : " AND id=?"),
      owner,
      ...(id === undefined ? [] : [id]),
    )
    .map(
      (row) =>
        ({ id: row.id, remote: row.remote, ...JSON.parse(row.state) }) as Link,
    );
}
function remember(
  db: SQLiteDatabase,
  owner: string,
  { id, remote, base, sent }: Link,
) {
  db.runSync(
    "INSERT INTO round_links(owner,id,remote,state) VALUES(?,?,?,?) ON CONFLICT(owner,id) DO UPDATE SET remote=excluded.remote,state=excluded.state",
    owner,
    id,
    remote,
    JSON.stringify({ base, sent }),
  );
}
// Reuse existing snapshots as the durable retry queue. A missing local
// round means deletion, while "sent" means a write was never acknowledged.
export function pendingIds(db: SQLiteDatabase, owner: string) {
  return db
    .getAllSync<{ id: string }>(
      `SELECT l.id FROM round_links l
 LEFT JOIN rounds r ON r.owner=l.owner AND r.id=l.id
 WHERE l.owner=? AND (r.id IS NULL OR json_type(l.state,'$.sent')='object')`,
      owner,
    )
    .map((row) => row.id);
}
function forget(db: SQLiteDatabase, owner: string, id: string) {
  db.runSync("DELETE FROM round_links WHERE owner=? AND id=?", owner, id);
}
function local(db: SQLiteDatabase, owner: string, id: string) {
  const row = db.getFirstSync<{ body: string }>(
    "SELECT body FROM rounds WHERE owner=? AND id=?",
    owner,
    id,
  );
  return row ? (JSON.parse(row.body) as Round) : undefined;
}

export function resolve(
  db: SQLiteDatabase,
  owner: string,
  { id, cloud }: Conflict,
  phone: boolean,
) {
  const current = local(db, owner, id);
  if (!current) return;
  if (!cloud) {
    // The server copy was removed. Re-upload only on an explicit choice.
    if (phone) forget(db, owner, id);
    return;
  }
  db.withTransactionSync(() => {
    if (!phone) saveRound(db, owner, decode(cloud, current));
    else if (cloud.data.finished && !current.finished)
      saveRound(db, owner, { ...current, finished: true });
    remember(db, owner, { id, remote: cloud.id, base: cloud });
  });
}

export async function syncRounds(
  ctx: Context,
  target?: string,
): Promise<Result> {
  const { db, owner, courses, uuid, api, signal, changed } = ctx;
  if (!owner.trim()) throw Error("Sign in to sync rounds");
  const result: Result = { conflicts: [], offline: false, restored: false };
  const direct = target !== undefined;
  const index = new Map<string, string>(
    direct ? [] : (await api.index()).map((row) => [row.id, row.version]),
  );
  if (signal.aborted) return result;
  const queue = links(db, owner, target);
  const ids = new Set(queue.map((row) => row.id));
  const candidates = direct
    ? [local(db, owner, target)]
    : readRounds(db, owner);
  for (const round of candidates) {
    if (!round) continue;
    if (ids.has(round.id)) continue;
    // Before custom bags, marks used the club name as its ID. Replace those
    // local placeholders once, without changing historical labels or distances.
    const legacy = new Map<string, string>();
    for (const list of Object.values(round.marks)) {
      for (const mark of list) {
        const club = mark.club;
        if (
          !club ||
          /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(
            club.id,
          )
        )
          continue;
        if (!legacy.has(club.id)) legacy.set(club.id, uuid());
        mark.club = { ...club, id: legacy.get(club.id)! };
      }
    }
    if (legacy.size || !round.playedOn) {
      // Freeze the local playing date before the device changes time zone.
      round.playedOn = playedOn(round);
      saveRound(db, owner, round);
      changed(round.id);
    }
    const link = { id: round.id, remote: remoteId(uuid), base: null };
    remember(db, owner, link);
    queue.unshift(link);
  }

  async function reconcile(link: Link, force = false) {
    const { id, remote, base, sent } = link;
    const version = index.get(remote);
    // A normal edit needs only a conditional PUT. Read one round if a
    // previous response was lost or the server rejected a stale version.
    const cloud =
      force || (direct && sent)
        ? await api.load(remote)
        : direct
          ? base
          : base && base.version === version
            ? base
            : !version && !base && !sent
              ? null
              : await api.load(remote);
    if (signal.aborted) return;
    // Re-read after every fetch. The player may have recorded another shot,
    // finished, or deleted the round while the request was in flight.
    const round = local(db, owner, id);
    const known =
      cloud && (cloud.version === base?.version || equal(cloud.data, sent));
    if (!round) {
      // A link without a local round is a durable deletion request.
      if (cloud && !known) {
        // Another device edited it after deletion was queued. Restore the newer
        // version instead of deleting those edits automatically.
        db.withTransactionSync(() => {
          saveRound(db, owner, { ...decode(cloud), id });
          remember(db, owner, { id, remote, base: cloud });
        });
        result.restored = true;
        changed(id);
        return;
      }
      if (cloud) await api.remove(remote, cloud.version);
      if (!signal.aborted) forget(db, owner, id);
      return;
    }
    const data = encode(round, courses);
    if (cloud && equal(data, cloud.data)) {
      if (sent || cloud.version !== base?.version)
        remember(db, owner, { id, remote, base: cloud });
      return;
    }
    if (cloud && !known && base && equal(data, base.data)) {
      db.withTransactionSync(() => {
        saveRound(db, owner, decode(cloud, round));
        remember(db, owner, { id, remote, base: cloud });
      });
      changed(id);
      return;
    }
    if (
      (!cloud && base) ||
      (cloud && !known) ||
      (cloud?.data.finished && !data.finished)
    ) {
      result.conflicts.push({ id, cloud });
      return;
    }
    // A lost response must be distinguishable from an unrelated cloud edit
    // even if another offline change happened before the next attempt.
    remember(db, owner, { id, remote, base: cloud, sent: data });
    const saved = await api.put(remote, cloud?.version ?? null, data);
    if (!signal.aborted) remember(db, owner, { id, remote, base: saved });
  }

  for (const row of queue) {
    if (signal.aborted) return result;
    try {
      await reconcile(row);
    } catch (e) {
      if (e instanceof Stale && !signal.aborted) {
        try {
          await reconcile(row, true);
        } catch {
          result.offline = true;
        }
      } else result.offline = true;
    } finally {
      index.delete(row.remote);
    }
  }
  for (const remote of index.keys()) {
    if (signal.aborted) return result;
    try {
      const cloud = await api.load(remote);
      if (!cloud || signal.aborted) continue;
      db.withTransactionSync(() => {
        saveRound(db, owner, decode(cloud));
        remember(db, owner, { id: cloud.id, remote: cloud.id, base: cloud });
      });
      changed(cloud.id);
    } catch {
      result.offline = true;
    }
  }
  return result;
}
