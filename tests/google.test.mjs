import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { continueWithGoogle } from "../src/components/account/google.ts";

test("Google uses the registered app scheme and activates the returned Clerk session", async () => {
  const { expo } = JSON.parse(
    readFileSync(new URL("../app.json", import.meta.url)),
  );
  let session;
  const result = await continueWithGoogle(async (params) => {
    assert.deepEqual(params, {
      strategy: "oauth_google",
      redirectUrl: expo.scheme + "://oauth-native-callback",
    });
    return {
      createdSessionId: "sess_fixture",
      setActive: async (value) => {
        session = value.session;
      },
    };
  });
  assert.equal(result, "active");
  assert.equal(session, "sess_fixture");
});
test("cancelled, dismissed and incomplete flows do not sign in", async () => {
  for (const type of ["cancel", "dismiss", "success"]) {
    assert.equal(
      await continueWithGoogle(async () => ({
        authSessionResult: { type },
        setActive: assert.fail,
      })),
      type === "success" ? "incomplete" : "cancelled",
    );
  }
  await assert.rejects(
    continueWithGoogle(async () => {
      throw Error("offline");
    }),
    /offline/,
  );
});
