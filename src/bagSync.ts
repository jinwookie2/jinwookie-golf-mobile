import { golfClient } from "./golf.ts";
import type { Club, Snapshot } from "./bag";
export async function bagRequest(
  owner: string,
  getToken: () => Promise<string | null>,
  signal: AbortSignal,
  write?: { clubs: Club[]; expected: Snapshot },
): Promise<Snapshot> {
  const token = await getToken();
  if (!token || signal.aborted) throw Error("Session unavailable");
  const { bag } = golfClient((path, { method, body }) =>
    fetch("https://jinwookie-golf-api.vercel.app" + path, {
      cache: "no-store",
      method,
      headers: {
        "Cache-Control": "no-cache, no-store",
        Authorization: "Bearer " + token,
        "X-Golf-Account": owner,
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
      signal,
      redirect: "error",
    }),
  );
  const response = await (write
    ? bag.save(write.clubs, write.expected)
    : bag.get());
  if (!response.ok) throw Error("Bag unavailable");
  const data = await response.json();
  if (
    !Array.isArray(data.clubs) ||
    (!write && typeof data.exists !== "boolean")
  )
    throw Error("Bag sync unavailable");
  return !write && !data.exists ? null : data.clubs;
}
