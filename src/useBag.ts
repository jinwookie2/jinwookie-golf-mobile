import { useAuth } from "@clerk/expo";
import { randomUUID } from "expo-crypto";
import { starterBag, type Club } from "./bag";
import { bagRequest } from "./bagSync";
import { useOnlineData } from "./sync/useOnlineData";

export function useBag(owner: string) {
  const { getToken } = useAuth();
  const { data, status, refresh, run } = useOnlineData<Club[]>([], async (signal) => {
    const clubs = await bagRequest(owner, getToken, signal);
    if (clubs !== null) return clubs;
    const saved = await bagRequest(owner, getToken, signal, {
      clubs: starterBag(randomUUID), expected: null,
    });
    if (!saved) throw Error("Missing bag");
    return saved;
  });
  function update(clubs: Club[]) {
    return run(async (signal) => {
      const saved = await bagRequest(owner, getToken, signal, { clubs, expected: data });
      if (!saved) throw Error("Missing bag");
      return saved;
    });
  }
  return { clubs: data, status, update, refresh };
}
