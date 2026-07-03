export function getClientIp(request) {
  return request.headers.get("CF-Connecting-IP") || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "0.0.0.0";
}

export async function hashIp(ip, salt = "cf-cloakfree-demo") {
  const input = new TextEncoder().encode(`${salt}:${ip}`);
  const digest = await crypto.subtle.digest("SHA-256", input);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function ipToInt(ip) {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((part) => Number.isNaN(part) || part < 0 || part > 255)) {
    return null;
  }
  return parts.reduce((acc, part) => ((acc << 8) | part) >>> 0, 0);
}

export function ipv4InCidr(ip, cidr) {
  const [range, bitsText = "32"] = cidr.split("/");
  const ipInt = ipToInt(ip);
  const rangeInt = ipToInt(range);
  const bits = Number(bitsText);
  if (ipInt === null || rangeInt === null || Number.isNaN(bits) || bits < 0 || bits > 32) return false;
  const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
  return (ipInt & mask) === (rangeInt & mask);
}

function expandIpv6(ip) {
  if (!ip.includes(":")) return null;
  const [headText, tailText] = ip.toLowerCase().split("::");
  const head = headText ? headText.split(":") : [];
  const tail = tailText ? tailText.split(":") : [];
  const missing = 8 - head.length - tail.length;
  if (missing < 0 || (ip.includes("::") && ip.split("::").length > 2)) return null;
  const groups = [...head, ...Array(Math.max(missing, 0)).fill("0"), ...tail];
  if (groups.length !== 8) return null;
  return groups.map((group) => {
    if (!/^[0-9a-f]{1,4}$/.test(group)) return null;
    return Number.parseInt(group, 16);
  });
}

export function ipv6ToBigInt(ip) {
  const groups = expandIpv6(ip);
  if (!groups || groups.some((group) => group === null)) return null;
  return groups.reduce((acc, group) => (acc << 16n) + BigInt(group), 0n);
}

export function ipv6InCidr(ip, cidr) {
  const [range, bitsText = "128"] = cidr.split("/");
  const ipInt = ipv6ToBigInt(ip);
  const rangeInt = ipv6ToBigInt(range);
  const bits = Number(bitsText);
  if (ipInt === null || rangeInt === null || Number.isNaN(bits) || bits < 0 || bits > 128) return false;
  const mask = bits === 0 ? 0n : ((1n << BigInt(bits)) - 1n) << BigInt(128 - bits);
  return (ipInt & mask) === (rangeInt & mask);
}

export function ipInCidr(ip, cidr) {
  if (ip.includes(":") || cidr.includes(":")) return ipv6InCidr(ip, cidr);
  return ipv4InCidr(ip, cidr);
}
