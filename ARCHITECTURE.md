# Arquitetura

## Visão geral

Cada clique chega ao Worker na borda da Cloudflare. O Worker coleta metadados da requisição, consulta as listas do KV, calcula um score de risco e decide para onde redirecionar o visitante — tudo isso antes de qualquer resposta ao cliente.

```text
Clique de anúncio
  │
  ▼
Worker /click  ──── metadados: IP, país, colo, UA, referer, headers
  │            ──── KV: bad IPs, CIDRs, VPN/proxy/datacenter, países permitidos
  │            ──── scoring: regras ponderadas determinísticas
  │
  ├──▶ D1 visits (log de auditoria)
  │
  ├──▶ Safe Page      /safe.html       risco alto
  │
  ├──▶ Challenge Page /challenge.html  risco médio
  │        │
  │        └──▶ token HMAC + dwell ──▶ /api/challenge/complete
  │
  └──▶ Offer Page     /offer.html      risco baixo
           │
           └──▶ /api/event  (telemetria de dwell)
                    │
                    └──▶ D1 client_events
```

## Componentes

### Worker Router (`src/index.js`)

Ponto de entrada da borda. Despacha health check, stats autenticado, eventos de cliente, conclusão de challenge, roteamento de cliques e fallback para assets estáticos. Erros sempre fecham para a Safe Page.

### Motor de Scoring (`src/rules/scoring.js`)

Atribui um score numérico com base em:

- match exato de IP e CIDR em listas de IPs ruins, VPNs, proxies e datacenters
- metadados de país fornecidos pelo Cloudflare
- qualidade do user-agent e padrões de automação
- presença de headers de browser (`accept-language`, `sec-fetch-site`)
- sinais de clique pago (`gclid`, `fbclid`, `ttclid`, referers de redes de anúncios)

Os thresholds `CHALLENGE_THRESHOLD` e `RISK_THRESHOLD` são configuráveis via variáveis de ambiente.

### KV Intelligence Store

Arrays JSON compactos indexados por chave:

| Chave | Conteúdo |
|-------|----------|
| `bad_ips` | IPs individuais bloqueados |
| `bad_cidrs` | Ranges de reputação ruim |
| `vpn_cidrs` | Ranges de VPN conhecidos |
| `proxy_cidrs` | Ranges de proxy e Tor |
| `datacenter_cidrs` | ASNs e ranges de datacenter |
| `allowed_countries` | Países permitidos (lista branca) |

O script `scripts/update-lists.mjs` popula essas chaves a partir de fontes públicas gratuitas. Para volumes maiores, o caminho natural é sharding por prefixo de IP.

### D1 Audit Store

Duas tabelas simples: `visits` (uma linha por clique avaliado) e `client_events` (eventos de dwell do browser). IPs são hasheados com HMAC-SHA256 antes de qualquer escrita — o IP bruto nunca toca o banco.

### Fluxo de Challenge

Tráfego de risco médio recebe um token HMAC-SHA256 de curta duração (5 min) e cai em `/challenge.html`. Após o tempo de dwell configurado, o browser chama `/api/challenge/complete`. Token válido → Offer Page. Token inválido ou expirado → Safe Page.

### Admin Analytics

`GET /api/stats` exige `Authorization: Bearer <ADMIN_TOKEN>`. A página `/admin.html` pede o token no client-side e renderiza os últimos registros do D1 — decisões por tipo, score médio e visitas recentes.

### Assets Estáticos

As páginas em `public/` são servidas pelo binding de assets do Worker. O stack fica deployável como um único Worker mantendo a entrega estática no estilo Pages.

## Deploy

```bash
# 1. Dependências
npm install

# 2. Criar recursos na Cloudflare
npx wrangler d1 create cf_cloakfree
npx wrangler kv namespace create FILTER_KV
npx wrangler kv namespace create FILTER_KV --preview

# 3. Atualizar wrangler.toml com os IDs gerados

# 4. Aplicar migrations e seed inicial
npm run d1:migrate:remote
npm run kv:seed:remote

# 5. Definir segredos (obrigatório antes do primeiro deploy)
npx wrangler secret put IP_HASH_SALT
npx wrangler secret put ADMIN_TOKEN
npx wrangler secret put CHALLENGE_SECRET

# 6. Deploy
npm run deploy
```

## Decisões de design

**Por que Worker-only em vez de Pages Functions?**
A lógica de filtragem fica mais portável e inspecionável num Worker dedicado. Pages Functions funcionariam, mas amarrariam o roteamento ao deploy de frontend.

**Por que D1 em vez de KV para auditoria?**
Queries analíticas como "últimas 25 visitas ordenadas por data" são naturais em SQL. KV não tem índices.

**Por que não uma arquitetura de dois Workers?**
Separar um Worker público de um Worker de admin/ingestão faz sentido em produção, mas adiciona surface de configuração desnecessária para um portfolio.

## Melhorias futuras

- Cron Trigger para atualizar listas automaticamente sem intervenção manual
- Sharding de listas grandes no KV por prefixo (`bad_cidrs:10.`, `bad_cidrs:192.` etc.)
- Testes de integração com Miniflare/Vitest cobrindo roteamento e scoring
- Dashboard com série temporal de decisões, top países e hit rate por regra
