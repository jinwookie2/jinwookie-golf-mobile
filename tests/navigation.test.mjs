import assert from "node:assert/strict";
import test from "node:test";
import { redirectSystemPath } from "../src/app/+native-intent.ts";
import { redirectUrl } from "../src/components/account/google.ts";

test("OAuth callback parameters stay out of navigation history", () => {
  for (const suffix of ["", "?code=test", "#error=cancelled"]) {
    assert.equal(redirectSystemPath({ path: redirectUrl + suffix }), "/");
  }
});

test("round and other app links pass through unchanged", () => {
  for (const path of ["/round/abc", "com.jinwookie2.golf://round/123", redirectUrl + "-other"]) {
    assert.equal(redirectSystemPath({ path }), path);
  }
});
