/**
 * Garante que um path de redirect seja relativo (inicia com "/" e não contém "://").
 * Impede open redirect caso variáveis de ambiente sejam configuradas com URLs externas.
 */
function safePath(raw, fallback) {
  const p = String(raw || fallback);
  if (!p.startsWith("/") || p.includes("://")) {
    console.warn(`[config] Path inválido "${p}", usando fallback "${fallback}"`);
    return fallback;
  }
  return p;
}

export function getRuntimeConfig(env) {
  return {
    appName: env.APP_NAME || "CF-CloakFree",
    offerPath: safePath(env.OFFER_PATH, "/offer.html"),
    safePath: safePath(env.SAFE_PATH, "/safe.html"),
    challengePath: safePath(env.CHALLENGE_PATH, "/challenge.html"),
    minDwellMs: Number(env.MIN_DWELL_MS || 1800),
    challengeThreshold: Number(env.CHALLENGE_THRESHOLD || 35),
    riskThreshold: Number(env.RISK_THRESHOLD || 65),
    debugDecisions: String(env.DEBUG_DECISIONS || "false") === "true"
  };
}
