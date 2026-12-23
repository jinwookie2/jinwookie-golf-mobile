import { redirectUrl } from "../components/account/google.ts";

// Clerk consumes the OAuth response. Keep its URL out of navigation history.
export function redirectSystemPath({ path }: { path: string }) {
  return path.split(/[?#]/)[0] === redirectUrl ? "/" : path;
}
