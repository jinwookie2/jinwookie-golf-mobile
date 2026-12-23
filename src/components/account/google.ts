import type { useSSO } from "@clerk/expo";
export const redirectUrl = "com.jinwookie2.golf://oauth-native-callback";
export async function continueWithGoogle(
  start: ReturnType<typeof useSSO>["startSSOFlow"],
) {
  const { createdSessionId, setActive, authSessionResult } = await start({
    strategy: "oauth_google",
    redirectUrl,
  });
  if (
    authSessionResult?.type === "cancel" ||
    authSessionResult?.type === "dismiss"
  )
    return "cancelled";
  if (!createdSessionId || !setActive) return "incomplete";
  await setActive({ session: createdSessionId });
  return "active";
}
