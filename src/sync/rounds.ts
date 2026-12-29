import type { Round } from "../round";
import type { RoundClient } from "./client";
import { decode, encode, playedOn, type Snapshot } from "./snapshot.ts";

export type Entry = { round: Round; remote: string; version: string };

function entry(row: Snapshot, local?: Round): Entry {
  return { round: decode(row, local), remote: row.id, version: row.version };
}

export async function history(api: RoundClient, previous: Entry[], ids: Map<string, string>) {
  const index = await api.index();
  const known = new Map(previous.map((item) => [item.remote, item]));
  const result: Entry[] = [];
  async function load({ id, version }: { id: string; version: string }) {
    const old = known.get(id);
    if (old?.version === version) return old;
    const row = await api.load(id);
    if (!row) return null;
    const item = entry(row, old?.round);
    item.round.id = ids.get(id) ?? item.round.id;
    return item;
  }
  // Limit concurrent detail requests while preserving index order.
  for (let i = 0; i < index.length; i += 6) {
    const batch = await Promise.all(index.slice(i, i + 6).map(load));
    for (const item of batch) if (item) result.push(item);
  }
  return result;
}

export async function saveEntry(api: RoundClient, round: Round, old?: Entry) {
  const row = await api.put(old?.remote ?? round.id, old?.version ?? null, encode(round));
  return entry(row, round);
}

export function sortedRounds(entries: Entry[]) {
  return entries.map(({ round }) => round)
    .sort((a, b) => playedOn(b).localeCompare(playedOn(a)));
}
