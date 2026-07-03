export function getRuntimeConfig(env) {
  return {
    appName: env.APP_NAME || "CF-CloakFree",
    offerPath: env.OFFER_PATH || "/offer.html",
    safePath: env.SAFE_PATH || "/safe.html",
    challengePath: env.CHALLENGE_PATH || "/challenge.html",
    minDwellMs: Number(env.MIN_DWELL_MS || 1800),
    challengeThreshold: Number(env.CHALLENGE_THRESHOLD || 35),
    riskThreshold: Number(env.RISK_THRESHOLD || 65),
    debugDecisions: String(env.DEBUG_DECISIONS || "false") === "true"
  };
}
