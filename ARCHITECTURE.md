# Architecture

## Goal

CF-CloakFree demonstrates a free Cloudflare-native traffic filtering stack for ad campaign protection. The Worker evaluates each click at the edge, sends suspicious traffic to a Safe Page, and sends qualified traffic to an Offer Page.

## Text Diagram

```text
Ad Click
  |
  v
Cloudflare Worker /click
  |
  |-- request metadata: IP, country, colo, UA, referer, headers
  |-- KV lookups: bad IPs, CIDRs, VPN/proxy/datacenter ranges, allowed countries
  |-- scoring engine: deterministic weighted rules
  |
  +--> D1 visits audit log
  |
  +--> Safe Page      (/safe.html)      when risk >= safe threshold
  |
  +--> Challenge Page (/challenge.html) when risk is medium
  |       |
  |       `--> signed token + dwell wait -> /api/challenge/complete
  |
  `--> Offer Page     (/offer.html)     when risk < challenge threshold
          |
          `--> /api/event client dwell telemetry
                    |
                    `--> D1 client_events
```

## Components

### Worker Router

`src/index.js` is the edge entrypoint. It handles health checks, authenticated stats, client events, challenge completion, click routing, and static asset fallback. Errors intentionally fail closed to the Safe Page.

### Scoring Engine

`src/rules/scoring.js` assigns a risk score using:

- exact and CIDR IP intelligence matches;
- VPN, proxy, and datacenter ranges;
- Cloudflare country metadata;
- user-agent quality and automation patterns;
- browser request headers;
- ad click signals such as `gclid`, `fbclid`, `ttclid`, and major ad referers.

The score thresholds are configured through `CHALLENGE_THRESHOLD` and `RISK_THRESHOLD`.

### KV Intelligence Store

KV stores compact JSON arrays:

- `bad_ips`
- `bad_cidrs`
- `vpn_cidrs`
- `proxy_cidrs`
- `datacenter_cidrs`
- `allowed_countries`

In production, a scheduled ingestion job should fetch public lists, normalize IPv4/IPv6 ranges, deduplicate entries, and write compact shards to KV.

The included `scripts/update-lists.mjs` uses only free public sources that do not require login or API keys. Account-based sources such as MaxMind GeoLite2 can be added later after accepting their license terms.

### D1 Audit Store

D1 stores decisions and client events. IP addresses are hashed before persistence. The schema is intentionally small enough to understand during a portfolio review while still showing operational thinking.

### Challenge Flow

Medium-risk traffic receives a short-lived HMAC-signed token and lands on `/challenge.html`. After the configured dwell time, the browser calls `/api/challenge/complete`. Valid tokens are redirected to the Offer Page; invalid or expired tokens fail closed to the Safe Page.

### Admin Analytics

`/api/stats` requires `Authorization: Bearer <ADMIN_TOKEN>`. `/admin.html` is a static dashboard that asks for the token client-side and renders recent D1 audit rows.

### Pages / Static Assets

The static pages under `public/` are served through the Worker asset binding. This keeps the stack deployable as one Worker while still demonstrating Pages-style static delivery.

## Deployment Steps

1. Install dependencies.

   ```bash
   npm install
   ```

2. Create Cloudflare resources.

   ```bash
   npx wrangler d1 create cf_cloakfree
   npx wrangler kv namespace create FILTER_KV
   npx wrangler kv namespace create FILTER_KV --preview
   ```

3. Update `wrangler.toml` with the generated IDs.

4. Apply D1 migrations.

   ```bash
   npm run d1:migrate:remote
   ```

5. Seed starter KV values.

   ```bash
   npm run kv:seed:remote
   ```

6. Add a hashing secret.

   ```bash
   npx wrangler secret put IP_HASH_SALT
   npx wrangler secret put ADMIN_TOKEN
   npx wrangler secret put CHALLENGE_SECRET
   ```

7. Deploy.

   ```bash
   npm run deploy
   ```

## Security and Ethics

This project is framed as traffic filtering and campaign protection. Do not use it to violate ad platform policies, hide prohibited offers, or mislead reviewers. For legitimate use, document what is filtered, keep allow/block logic auditable, and provide a neutral Safe Page that does not impersonate another service.

## 2026 Improvement Path

- Add a scheduled ingestion Worker for public list updates.
- Store large list shards by prefix in KV to reduce read size and latency.
- Add role-based admin access for `/api/stats`.
- Add Miniflare/Vitest tests for scoring and routing behavior.
- Add richer dashboard views for daily decisions, top countries, and rule hit rates.
