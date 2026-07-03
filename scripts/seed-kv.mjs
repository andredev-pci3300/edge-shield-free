import { execFileSync } from "node:child_process";

const mode = process.argv.includes("--remote") ? "--remote" : "--local";
const namespace = "FILTER_KV";

const seeds = {
  bad_ips: ["203.0.113.10"],
  bad_cidrs: ["198.51.100.0/24"],
  vpn_cidrs: ["192.0.2.0/28"],
  proxy_cidrs: ["192.0.2.64/27"],
  datacenter_cidrs: ["198.51.100.128/25"],
  allowed_countries: ["US", "BR", "PT", "CA", "GB", "AU"]
};

for (const [key, value] of Object.entries(seeds)) {
  execFileSync(
    "npx",
    ["wrangler", "kv", "key", "put", key, JSON.stringify(value), "--binding", namespace, mode],
    { stdio: "inherit", shell: process.platform === "win32" }
  );
}
