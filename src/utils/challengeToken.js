function base64Url(buffer) {
  const bytes = buffer instanceof ArrayBuffer ? new Uint8Array(buffer) : new TextEncoder().encode(buffer);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

async function sign(value, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret || "cf-cloakfree-demo"),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  return base64Url(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value)));
}

export async function createChallengeToken(visitId, env) {
  const expiresAt = Date.now() + 5 * 60 * 1000;
  const payload = `${visitId}.${expiresAt}`;
  return `${payload}.${await sign(payload, env.CHALLENGE_SECRET || env.IP_HASH_SALT)}`;
}

export async function verifyChallengeToken(token, env) {
  const parts = String(token || "").split(".");
  if (parts.length !== 3) return null;
  const [visitId, expiresAtText, signature] = parts;
  if (Date.now() > Number(expiresAtText)) return null;
  const payload = `${visitId}.${expiresAtText}`;
  const expected = await sign(payload, env.CHALLENGE_SECRET || env.IP_HASH_SALT);
  return signature === expected ? { visitId } : null;
}
