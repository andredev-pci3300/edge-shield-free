import { getClientIp } from "../utils/ip.js";
import { loadLists, matchIpLists } from "../services/kvLists.js";

const BOT_UA_PATTERNS = [
  /bot/i,
  /crawler/i,
  /spider/i,
  /headless/i,
  /phantomjs/i,
  /selenium/i,
  /curl/i,
  /wget/i,
  /python-requests/i,
  /go-http-client/i
];

const AD_REFERERS = [/facebook\.com/i, /instagram\.com/i, /tiktok\.com/i, /google\./i, /gclid=/i, /fbclid=/i, /ttclid=/i];

export async function evaluateRequest(request, env, config) {
  const ip = getClientIp(request);
  const url = new URL(request.url);
  const ua = request.headers.get("user-agent") || "";
  const referer = request.headers.get("referer") || "";
  const country = request.cf?.country || "XX";
  const colo = request.cf?.colo || "unknown";
  const lists = await loadLists(env);
  const reasons = [];
  let score = 0;

  for (const reason of matchIpLists(ip, lists)) {
    reasons.push(reason);
    score += reason.includes("datacenter") ? 30 : 70;
  }

  if (!ua || ua.length < 20) {
    reasons.push("missing_or_short_user_agent");
    score += 20;
  }

  if (BOT_UA_PATTERNS.some((pattern) => pattern.test(ua))) {
    reasons.push("automation_user_agent");
    score += 35;
  }

  if (lists.allowed_countries.length > 0 && !lists.allowed_countries.includes(country)) {
    reasons.push("country_not_allowed");
    score += 25;
  }

  if (!request.headers.get("accept-language")) {
    reasons.push("missing_accept_language");
    score += 10;
  }

  if (!request.headers.get("sec-fetch-site")) {
    reasons.push("missing_sec_fetch_headers");
    score += 8;
  }

  if (!AD_REFERERS.some((pattern) => pattern.test(referer)) && !AD_REFERERS.some((pattern) => pattern.test(url.search))) {
    reasons.push("no_ad_click_signal");
    score += 12;
  }

  const decision = score >= config.riskThreshold ? "safe" : score >= config.challengeThreshold ? "challenge" : "offer";
  return {
    decision,
    riskScore: Math.min(score, 100),
    reasons,
    ip,
    country,
    colo,
    userAgent: ua,
    referer,
    path: url.pathname
  };
}
