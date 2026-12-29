import { golfClient, type RequestOptions } from "../golf.ts";
import type { Data, Snapshot } from "./snapshot";
type Entry = { id: string; version: string };
export type RoundClient = {
  index: () => Promise<Entry[]>;
  load: (id: string) => Promise<Snapshot | null>;
  put: (id: string, expected: string | null, data: Data) => Promise<Snapshot>;
  remove: (id: string, version: string) => Promise<void>;
};
export class Stale extends Error {}
export function client(
  owner: string,
  token: () => Promise<string | null>,
  signal: AbortSignal,
): RoundClient {
  const base = "https://jinwookie-golf-api.vercel.app";
  async function request(
    path: string,
    { method, body, ifMatch }: RequestOptions,
  ) {
    const controller = new AbortController();
    const cancel = () => controller.abort();
    signal.addEventListener("abort", cancel);
    const timeout = setTimeout(cancel, 15000);
    try {
      const jwt = await token();
      if (!jwt || signal.aborted || controller.signal.aborted)
        throw Error("Session unavailable");
      const response = await fetch(base + path, {
        cache: "no-store",
        method,
        signal: controller.signal,
        redirect: "error",
        headers: {
          "Cache-Control": "no-cache, no-store",
          Authorization: "Bearer " + jwt,
          "X-Golf-Account": owner,
          "Content-Type": "application/json",
          ...(ifMatch ? { "If-Match": ifMatch } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      // Consume the response while the request timeout is still active.
      if (response.status === 409) throw new Stale("Round changed");
      if (!response.ok && response.status !== 404)
        throw Error("Round sync unavailable");
      if (response.ok && response.status !== 204) {
        return await response.json();
      }
      if (response.status === 404 && method !== "GET")
        throw Error("Round not found");
      return null;
    } finally {
      clearTimeout(timeout);
      signal.removeEventListener("abort", cancel);
    }
  }
  const { rounds } = golfClient(request);
  function check(id: string, row: Snapshot) {
    if (
      row?.id !== id ||
      !row.version ||
      !Array.isArray(row.data?.scores) ||
      !Array.isArray(row.data?.tracks) ||
      !row.tee?.pars?.length
    )
      throw Error("Invalid round");
    const { version, data, course, tee } = row;
    return { id, version, data, course, tee };
  }
  return {
    async index() {
      const entries: Entry[] = [];
      let before: string | null = null;
      do {
        const page = await rounds.list(before);
        if (
          !Array.isArray(page?.rounds) ||
          page.rounds.some((r: Entry) => !r.id || !r.version) ||
          (page.before != null &&
            (!page.rounds.length || (before && page.before >= before)))
        )
          throw Error("Invalid round index");
        for (const { id, version } of page.rounds)
          entries.push({ id, version });
        before = page.before;
      } while (before);
      return entries;
    },
    async load(id) {
      const row = await rounds.get(id);
      return row === null ? null : check(id, row);
    },
    async put(id, expected, data) {
      return check(id, await rounds.save(id, expected, data));
    },
    async remove(id, version) {
      await rounds.remove(id, version);
    },
  };
}
