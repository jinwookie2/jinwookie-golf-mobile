import type { Club, Snapshot } from "./bag";
export async function bagRequest(
  owner: string,
  getToken: () => Promise<string | null>,
  signal: AbortSignal,
  write?: { clubs: Club[]; expected: Snapshot },
): Promise<Snapshot> {
  const token = await getToken();
  if (!token || signal.aborted) throw Error("Session unavailable");
  const response = await fetch(
    "https://jinwookie-golf-api.vercel.app/api/bag",
    {
      method: write ? "PUT" : "GET",
      headers: {
        Authorization: "Bearer " + token,
        "X-Golf-Account": owner,
        "Content-Type": "application/json",
      },
      body: write ? JSON.stringify(write) : undefined,
      signal,
      redirect: "error",
    },
  );
  if (!response.ok) throw Error("Bag unavailable");
  const data = await response.json();
  if (
    !Array.isArray(data.clubs) ||
    (!write && typeof data.exists !== "boolean")
  )
    throw Error("Bag sync unavailable");
  return !write && !data.exists ? null : data.clubs;
}
