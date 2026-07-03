# CF-CloakFree

CF-CloakFree is a free Cloudflare portfolio project for edge traffic filtering. It routes suspicious traffic to a Safe Page and qualified ad traffic to an Offer Page using Cloudflare Workers, Pages static assets, D1, and KV.

This is not a commercial cloaking bypass product. It is a clean engineering demonstration of privacy-conscious request scoring, public IP intelligence ingestion, behavioral telemetry, and serverless architecture on Cloudflare's free ecosystem.

## Features

- Cloudflare Worker request router with modular risk scoring.
- Cloudflare Pages-style static Safe and Offer pages served through Worker assets.
- Medium-risk Challenge Page with signed short-lived challenge tokens.
- Authenticated admin stats endpoint and static analytics dashboard.
- KV-backed IP intelligence lists for bad IPs, VPNs, proxies, datacenters, and allowed countries.
- D1 audit trail for visits and client-side dwell events.
- Lightweight checks for user agent, country, ad click signals, browser headers, and public list matches.
- IPv4 and IPv6 CIDR matching.
- Privacy-conscious logging: IP addresses are hashed before storage.
- Structured docs and deploy steps for portfolio review.

## Architecture Options Considered

1. Worker-only router with KV lists and D1 audit log.
   - Pros: simple, cheap, fast, easy to inspect, works on free-tier primitives.
   - Cons: list ingestion is manual unless scheduled jobs are added later.

2. Pages app with Pages Functions, KV, and D1.
   - Pros: familiar frontend deployment and colocated functions.
   - Cons: filtering logic is less portable than a dedicated Worker router.

3. Two-Worker architecture: public router plus private admin/ingestion Worker.
   - Pros: cleaner separation, safer admin surface, scalable ingestion.
   - Cons: more moving parts and more setup for a portfolio demo.

4. Worker plus Queue-based asynchronous enrichment.
   - Pros: best production direction for heavy list updates and analytics.
   - Cons: queues add complexity and are not needed for the first free implementation.

The implemented architecture uses option 1 because it is the clearest portfolio slice: the edge decision path is obvious, the data stores are visible, and the whole stack can run cheaply.

## Project Structure

```text
.
|-- src/
|   |-- index.js              # Worker entrypoint and route dispatch
|   |-- config.js             # Runtime configuration from env vars
|   |-- rules/scoring.js      # Traffic scoring rules
|   |-- services/kvLists.js   # KV list loading and matching
|   |-- services/auditLog.js  # D1 visit/event persistence
|   |-- routes/admin.js       # Basic stats endpoint
|   `-- utils/                # HTTP and IP helpers
|-- public/                   # Safe, offer, and demo pages
|-- migrations/               # D1 schema
|-- scripts/seed-kv.mjs       # Local/remote KV seed helper
|-- scripts/update-lists.mjs  # Free public source updater
|-- config/sources.json       # Suggested public intelligence sources
|-- ARCHITECTURE.md
|-- ETHICS.md
|-- wrangler.toml
`-- package.json
```

## Local Setup

```bash
npm install
npx wrangler d1 create cf_cloakfree
npx wrangler kv namespace create FILTER_KV
npx wrangler kv namespace create FILTER_KV --preview
```

Copy the generated IDs into `wrangler.toml`, then run:

```bash
npm run d1:migrate:local
npm run kv:seed:local
npm run dev
```

Open the local Worker URL and visit `/click?gclid=demo`.

Run tests with:

```bash
npm test
```

## Deployment

```bash
npm run d1:migrate:remote
npm run kv:seed:remote
npm run deploy
```

For production, replace demo KV entries with normalized public lists and set a real secret:

```bash
npx wrangler secret put IP_HASH_SALT
npx wrangler secret put ADMIN_TOKEN
npx wrangler secret put CHALLENGE_SECRET
```

Visit `/admin.html` and enter the admin token to view private stats.

## Updating Lists With Free Sources

The automatic updater intentionally uses only public sources that do not require login or API keys:

```bash
npm run lists:update:local
npm run lists:update:remote
```

The updater currently pulls:

- Tor bulk exit list;
- stamparm/ipsum;
- FireHOL level 1;
- FireHOL proxy lists.

MaxMind GeoLite2 and IP2Location remain documented as useful enrichment sources, but they are not used by the automatic script because they may require account setup, license acceptance, or downloaded database handling.

## Useful Public Sources

- MaxMind GeoLite2: https://www.maxmind.com/en/geoip-databases
- IP2Location free database: https://www.ip2location.com/free-database
- josephryan/bad-ip-list: https://github.com/josephryan/bad-ip-list
- FireHOL blocklist-ipsets: https://github.com/firehol/blocklist-ipsets
- stamparm/ipsum: https://github.com/stamparm/ipsum
- Tor bulk exit list: https://check.torproject.org/torbulkexitlist

Always check licensing and update frequency before using third-party lists in a client project.

## Portfolio Notes

The strongest parts of this project are the clear edge architecture, modular scoring rules, privacy-aware logging, signed challenge flow, authenticated analytics, IPv6-aware CIDR matching, and realistic Cloudflare bindings. Strong next improvements would be Miniflare/Vitest integration tests, scheduled list ingestion, KV sharding for very large lists, and richer rule-hit analytics.
