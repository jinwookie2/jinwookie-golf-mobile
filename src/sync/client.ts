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
  const base = "https://jinwookie-golf-api.vercel.app/api/rounds";
  async function request(
    path: string,
    method = "GET",
    body?: unknown,
    version?: string,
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
        method,
        signal: controller.signal,
        redirect: "error",
        headers: {
          Authorization: "Bearer " + jwt,
          "X-Golf-Account": owner,
          "Content-Type": "application/json",
          ...(version ? { "If-Match": '"' + version + '"' } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (response.status === 404 && method === "GET" && path.startsWith("/"))
        return null;
      if (response.status === 409) throw new Stale("Round changed");
      if (!response.ok) throw Error("Round sync unavailable");
      if (response.status === 204) return null;
      return await response.json();
    } finally {
      clearTimeout(timeout);
      signal.removeEventListener("abort", cancel);
    }
  }
  function check(id: string, row: Snapshot) {
    if (
      row?.id !== id ||
      !row.version ||
      !Array.isArray(row.data?.scores) ||
      !Array.isArray(row.data?.tracks) ||
      !row.tee?.pars?.length
    )
      throw Error("Invalid round");
    return row;
  }
  return {
    async index() {
      const entries: Entry[] = [];
      let before: string | null = null;
      do {
        const page = await request(
          "?sync=1" + (before ? "&before=" + encodeURIComponent(before) : ""),
        );
        if (
          !Array.isArray(page?.rounds) ||
          page.rounds.some((r: Entry) => !r.id || !r.version) ||
          (page.before != null &&
            (!page.rounds.length || (before && page.before >= before)))
        )
          throw Error("Invalid round index");
        entries.push(...page.rounds);
        before = page.before;
      } while (before);
      return entries;
    },
    async load(id) {
      const row = await request("/" + encodeURIComponent(id) + "?sync=1");
      return row === null ? null : check(id, row);
    },
    async put(id, expected, data) {
      return check(
        id,
        await request("/" + encodeURIComponent(id), "PUT", {
          ...data,
          expected,
        }),
      );
    },
    async remove(id, version) {
      await request("/" + encodeURIComponent(id), "DELETE", undefined, version);
    },
  };
}
