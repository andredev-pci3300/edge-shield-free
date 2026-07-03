function toBytes(value) {
  return new TextEncoder().encode(value);
}

export async function timingSafeEqual(left, right) {
  const leftBytes = toBytes(left);
  const rightBytes = toBytes(right);
  if (leftBytes.length !== rightBytes.length) return false;
  const key = await crypto.subtle.importKey("raw", toBytes("cf-cloakfree-auth"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const [leftMac, rightMac] = await Promise.all([
    crypto.subtle.sign("HMAC", key, leftBytes),
    crypto.subtle.sign("HMAC", key, rightBytes)
  ]);
  return [...new Uint8Array(leftMac)].every((byte, index) => byte === new Uint8Array(rightMac)[index]);
}

export async function isAuthorized(request, env) {
  const configured = env.ADMIN_TOKEN;
  if (!configured) return false;
  const header = request.headers.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) return false;
  return timingSafeEqual(token, configured);
}
