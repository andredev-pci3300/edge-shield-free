# Edge Shield Free

Um filtro de tráfego serverless rodando inteiramente no free tier da Cloudflare — Workers, Pages assets, D1 e KV. Cada clique é avaliado na borda: tráfego legítimo segue para a landing page, tráfego suspeito vai para uma página segura, e casos intermediários passam por um challenge antes de continuar.

O projeto existe como demonstração de arquitetura, não como produto comercial de bypass.

## O que ele faz

- Avalia cada requisição com um motor de pontuação determinístico: IP, país, user-agent, headers do browser, sinais de clique de anúncio
- Mantém listas de IPs ruins, VPNs, proxies e datacenters no KV, atualizáveis por fontes públicas gratuitas
- Registra decisões e eventos de dwell no D1 com IPs sempre hasheados antes do armazenamento
- Fluxo de challenge com token HMAC de curta duração para tráfego de risco médio
- Dashboard de analytics autenticado por Bearer token
- CIDR matching para IPv4 e IPv6

## Estrutura

```text
src/
  index.js              # Entrypoint do Worker e dispatch de rotas
  config.js             # Configuração via variáveis de ambiente
  rules/scoring.js      # Motor de pontuação de risco
  services/kvLists.js   # Carregamento e match de listas do KV
  services/auditLog.js  # Persistência de visitas e eventos no D1
  routes/admin.js       # Endpoint de stats
  utils/                # Helpers de HTTP, IP e criptografia

public/                 # Páginas estáticas (safe, offer, challenge, admin)
migrations/             # Schema D1
scripts/                # Seed e atualização de listas
config/sources.json     # Fontes públicas documentadas
```

## Rodando localmente

```bash
npm install
npx wrangler d1 create cf_cloakfree
npx wrangler kv namespace create FILTER_KV
npx wrangler kv namespace create FILTER_KV --preview
```

Copie os IDs gerados para o `wrangler.toml`, depois:

```bash
npm run d1:migrate:local
npm run kv:seed:local
npm run dev
```

Abra a URL local e acesse `/click?gclid=demo` para ver o fluxo completo.

```bash
npm test
```

## Deploy

```bash
npm run d1:migrate:remote
npm run kv:seed:remote
npm run deploy
```

Defina os segredos antes de ir para produção:

```bash
npx wrangler secret put IP_HASH_SALT
npx wrangler secret put ADMIN_TOKEN
npx wrangler secret put CHALLENGE_SECRET
```

Acesse `/admin.html` e informe o token para ver o painel de analytics.

## Atualizando as listas

O script usa apenas fontes públicas sem necessidade de login ou API key:

```bash
npm run lists:update:remote
```

Fontes incluídas: Tor exit list, stamparm/ipsum, FireHOL level 1, FireHOL proxies.

Fontes como MaxMind GeoLite2 e IP2Location estão documentadas em `config/sources.json` mas requerem aceitação de licença manual.

## Referências de fontes

| Fonte | Tipo |
|-------|------|
| [FireHOL blocklist-ipsets](https://github.com/firehol/blocklist-ipsets) | IPs ruins, proxies, datacenters |
| [stamparm/ipsum](https://github.com/stamparm/ipsum) | Reputação de IPs |
| [Tor bulk exit list](https://check.torproject.org/torbulkexitlist) | Saídas Tor |
| [josephryan/bad-ip-list](https://github.com/josephryan/bad-ip-list) | IPs ruins |
| [MaxMind GeoLite2](https://www.maxmind.com/en/geoip-databases) | Geo / ASN |
| [IP2Location free](https://www.ip2location.com/free-database) | Proxy / VPN |

## Próximos passos naturais

- Ingestion agendada com Cron Triggers para atualizar listas automaticamente
- Sharding de listas grandes no KV por prefixo de IP
- Testes de integração com Miniflare/Vitest
- Visualizações de analytics por país, regra e janela de tempo
