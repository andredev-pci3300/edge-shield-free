import { execFileSync } from "node:child_process";

const mode = process.argv.includes("--remote") ? "--remote" : "--local";
const binding = "FILTER_KV";

const sources = [
  {
    name: "tor_exit_nodes",
    key: "proxy_cidrs",
    url: "https://check.torproject.org/torbulkexitlist"
  },
  {
    name: "stamparm_ipsum",
    key: "bad_ips",
    url: "https://raw.githubusercontent.com/stamparm/ipsum/master/ipsum.txt"
  },
  {
    name: "firehol_level1",
    key: "bad_cidrs",
    url: "https://raw.githubusercontent.com/firehol/blocklist-ipsets/master/firehol_level1.netset"
  },
  {
    name: "firehol_proxies",
    key: "proxy_cidrs",
    url: "https://raw.githubusercontent.com/firehol/blocklist-ipsets/master/proxies_1d.ipset"
  }
];

function extractEntries(text, allowSingleIps) {
  const entries = new Set();
  for (const line of text.split(/\r?\n/)) {
    const value = line.trim().split(/\s+/)[0];
    if (!value || value.startsWith("#")) continue;
    if (/^[0-9a-f:.]+\/\d+$/i.test(value)) entries.add(value);
    if (allowSingleIps && /^(?:\d{1,3}\.){3}\d{1,3}$/.test(value)) entries.add(value);
  }
  return entries;
}

async function fetchSource(source) {
  const response = await fetch(source.url, { headers: { "user-agent": "cf-cloakfree-list-updater" } });
  if (!response.ok) throw new Error(`${source.name} failed with ${response.status}`);
  return response.text();
}

function putKv(key, value) {
  execFileSync(
    "npx",
    ["wrangler", "kv", "key", "put", key, JSON.stringify(value), "--binding", binding, mode],
    { stdio: "inherit", shell: process.platform === "win32" }
  );
}

const merged = {
  bad_ips: new Set(),
  bad_cidrs: new Set(),
  vpn_cidrs: new Set(),
  proxy_cidrs: new Set(),
  datacenter_cidrs: new Set()
};

for (const source of sources) {
  const text = await fetchSource(source);
  const entries = extractEntries(text, source.key === "bad_ips" || source.name === "tor_exit_nodes");
  for (const entry of entries) {
    if (entry.includes("/") || source.key !== "bad_ips") merged[source.key].add(entry.includes("/") ? entry : `${entry}/32`);
    else merged[source.key].add(entry);
  }
}

for (const [key, values] of Object.entries(merged)) {
  putKv(key, [...values].sort().slice(0, 5000));
}

putKv("list_metadata", {
  updatedAt: new Date().toISOString(),
  mode,
  sources: sources.map(({ name, url }) => ({ name, url })),
  note: "Only free public sources that do not require login or API keys are used by this script."
});
