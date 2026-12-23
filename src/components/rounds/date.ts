import type { Round } from "../../round";
import { playedOn } from "../../sync/snapshot";

export const date = (r: Round) =>
  new Date(playedOn(r) + "T12:00:00").toLocaleDateString();
