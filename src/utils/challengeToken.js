import { timingSafeEqual } from "./auth.js";

function base64Url(buffer) {
  const bytes = buffer instanceof ArrayBuffer ? new Uint8Array(buffer) : new TextEncoder().encode(buffer);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

async function sign(value, secret) {
  if (!secret) throw new Error("CHALLENGE_SECRET is required but not configured.");
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  return base64Url(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value)));
}

export async function createChallengeToken(visitId, env) {
  const expiresAt = Date.now() + 5 * 60 * 1000;
  const payload = `${visitId}.${expiresAt}`;
  return `${payload}.${await sign(payload, env.CHALLENGE_SECRET)}`;
}

export async function verifyChallengeToken(token, env) {
  const parts = String(token || "").split(".");
  if (parts.length !== 3) return null;
  const [visitId, expiresAtText, signature] = parts;
  if (Date.now() > Number(expiresAtText)) return null;
  const payload = `${visitId}.${expiresAtText}`;
  const expected = await sign(payload, env.CHALLENGE_SECRET);
  const valid = await timingSafeEqual(signature, expected);
  return valid ? { visitId } : null;
}
