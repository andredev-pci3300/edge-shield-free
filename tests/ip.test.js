import assert from "node:assert/strict";
import test from "node:test";

import { ipInCidr } from "../src/utils/ip.js";

test("matches IPv4 CIDR ranges", () => {
  assert.equal(ipInCidr("198.51.100.42", "198.51.100.0/24"), true);
  assert.equal(ipInCidr("198.51.101.42", "198.51.100.0/24"), false);
});

test("matches IPv6 CIDR ranges", () => {
  assert.equal(ipInCidr("2001:db8:abcd::10", "2001:db8:abcd::/48"), true);
  assert.equal(ipInCidr("2001:db8:abce::10", "2001:db8:abcd::/48"), false);
});
