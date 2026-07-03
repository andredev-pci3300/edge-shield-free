import { getRuntimeConfig } from "./config.js";
import { evaluateRequest } from "./rules/scoring.js";
import { logClientEvent, logVisit } from "./services/auditLog.js";
import { handleStats } from "./routes/admin.js";
import { isAuthorized } from "./utils/auth.js";
import { createChallengeToken, verifyChallengeToken } from "./utils/challengeToken.js";
import { json, redirect } from "./utils/http.js";

export default {
  async fetch(request, env, ctx) {
    const config = getRuntimeConfig(env);
    const url = new URL(request.url);

    try {
      if (url.pathname === "/api/health") {
        return json({ ok: true, app: config.appName, now: new Date().toISOString() });
      }

      if (url.pathname === "/api/stats") {
        if (!(await isAuthorized(request, env))) {
          return json({ error: "Unauthorized" }, { status: 401, headers: { "www-authenticate": "Bearer" } });
        }
        return handleStats(env);
      }

      if (url.pathname === "/api/challenge/complete") {
        const token = url.searchParams.get("token");
        const verified = await verifyChallengeToken(token, env);
        if (!verified) return redirect(config.safePath, 302);
        ctx.waitUntil(logClientEvent(env, request, { visitId: verified.visitId, eventType: "challenge_passed" }));
        return redirect(`${config.offerPath}?vid=${encodeURIComponent(verified.visitId)}`, 302);
      }

      if (url.pathname === "/api/event" && request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        ctx.waitUntil(logClientEvent(env, request, body));
        return json({ ok: true });
      }

      if (url.pathname === "/" || url.pathname === "/click") {
        const evaluation = await evaluateRequest(request, env, config);
        const visit = await logVisit(env, request, evaluation);
        let target = evaluation.decision === "offer" ? config.offerPath : config.safePath;
        if (evaluation.decision === "challenge") {
          const token = await createChallengeToken(visit.id, env);
          target = `${config.challengePath}?vid=${encodeURIComponent(visit.id)}&token=${encodeURIComponent(token)}&wait=${config.minDwellMs}`;
        }

        const response = redirect(target.includes("?") ? target : `${target}?vid=${encodeURIComponent(visit.id)}`);
        if (config.debugDecisions) {
          response.headers.set("x-cf-cloakfree-risk", String(evaluation.riskScore));
          response.headers.set("x-cf-cloakfree-reasons", evaluation.reasons.join(","));
        }
        return response;
      }

      return env.ASSETS.fetch(request);
    } catch (error) {
      console.error(JSON.stringify({ level: "error", message: error.message, stack: error.stack }));
      return redirect(config.safePath, 302);
    }
  }
};
