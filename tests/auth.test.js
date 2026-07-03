import assert from "node:assert/strict";
import test from "node:test";

import { isAuthorized } from "../src/utils/auth.js";

test("allows stats when bearer token matches configured admin token", async () => {
  const request = new Request("https://example.com/api/stats", {
    headers: { authorization: "Bearer secret-admin-token" }
  });

  assert.equal(await isAuthorized(request, { ADMIN_TOKEN: "secret-admin-token" }), true);
});

test("denies stats when bearer token is missing or wrong", async () => {
  const missing = new Request("https://example.com/api/stats");
  const wrong = new Request("https://example.com/api/stats", {
    headers: { authorization: "Bearer wrong" }
  });

  assert.equal(await isAuthorized(missing, { ADMIN_TOKEN: "secret-admin-token" }), false);
  assert.equal(await isAuthorized(wrong, { ADMIN_TOKEN: "secret-admin-token" }), false);
});
