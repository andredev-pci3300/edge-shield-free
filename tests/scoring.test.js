import assert from "node:assert/strict";
import test from "node:test";

import { evaluateRequest } from "../src/rules/scoring.js";

function envWithLists(lists = {}) {
  return {
    FILTER_KV: {
      async get(key) {
        return lists[key] || [];
      }
    }
  };
}

function request(url, headers = {}) {
  const req = new Request(url, { headers });
  Object.defineProperty(req, "cf", { value: { country: "US", colo: "IAD" } });
  return req;
}

test("routes low-risk ad traffic to offer", async () => {
  const result = await evaluateRequest(
    request("https://example.com/click?gclid=demo", {
      "user-agent": "Mozilla/5.0 AppleWebKit/537.36 Chrome/125 Safari/537.36",
      "accept-language": "en-US,en;q=0.9",
      "sec-fetch-site": "cross-site",
      "cf-connecting-ip": "203.0.113.44"
    }),
    envWithLists({ allowed_countries: ["US"] }),
    { riskThreshold: 65, challengeThreshold: 35 }
  );

  assert.equal(result.decision, "offer");
});

test("routes medium-risk traffic to challenge", async () => {
  const result = await evaluateRequest(
    request("https://example.com/click?gclid=demo", {
      "user-agent": "Mozilla/5.0 AppleWebKit/537.36 Chrome/125 Safari/537.36",
      "cf-connecting-ip": "203.0.113.44"
    }),
    envWithLists({ allowed_countries: ["US"] }),
    { riskThreshold: 65, challengeThreshold: 15 }
  );

  assert.equal(result.decision, "challenge");
});

test("routes listed VPN traffic to safe", async () => {
  const result = await evaluateRequest(
    request("https://example.com/click?gclid=demo", {
      "user-agent": "Mozilla/5.0 AppleWebKit/537.36 Chrome/125 Safari/537.36",
      "accept-language": "en-US,en;q=0.9",
      "sec-fetch-site": "cross-site",
      "cf-connecting-ip": "2001:db8:abcd::10"
    }),
    envWithLists({ vpn_cidrs: ["2001:db8:abcd::/48"], allowed_countries: ["US"] }),
    { riskThreshold: 65, challengeThreshold: 35 }
  );

  assert.equal(result.decision, "safe");
  assert.equal(result.reasons.includes("ip_vpn_cidr"), true);
});
