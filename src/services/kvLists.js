import { ipInCidr } from "../utils/ip.js";

const LIST_KEYS = ["bad_ips", "bad_cidrs", "vpn_cidrs", "proxy_cidrs", "datacenter_cidrs", "allowed_countries"];

export async function loadLists(env) {
  const pairs = await Promise.all(
    LIST_KEYS.map(async (key) => [key, await env.FILTER_KV.get(key, { type: "json" })])
  );
  return Object.fromEntries(pairs.map(([key, value]) => [key, Array.isArray(value) ? value : []]));
}

export function matchIpLists(ip, lists) {
  const reasons = [];
  if (lists.bad_ips.includes(ip)) reasons.push("ip_exact_bad_list");

  for (const [name, reason] of [
    ["bad_cidrs", "ip_bad_cidr"],
    ["vpn_cidrs", "ip_vpn_cidr"],
    ["proxy_cidrs", "ip_proxy_cidr"],
    ["datacenter_cidrs", "ip_datacenter_cidr"]
  ]) {
    if (lists[name].some((cidr) => ipInCidr(ip, cidr))) reasons.push(reason);
  }

  return reasons;
}
