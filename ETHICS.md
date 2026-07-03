# Ética e Uso Aceitável

CF-CloakFree é uma implementação de filtro de tráfego de borda para fins educacionais e de portfolio. O escopo legítimo inclui redução de fraude, proteção contra bots, análise de qualidade de tráfego pago e aprendizado de arquitetura serverless.

**Usos que este projeto não deve suportar:**

- enganar revisores de plataformas de anúncios
- ocultar produtos, claims ou práticas proibidas
- contornar políticas de plataforma
- coletar ou armazenar identificadores pessoais além do mínimo necessário para segurança

**Usos legítimos para os quais ele foi desenhado:**

- redirecionar bots, proxies, datacenters e tráfego de teste para uma página neutra
- proteger landing pages contra scraping e abuso automatizado
- medir qualidade de cliques por região, tipo de agente e sinais comportamentais
- manter regras de filtragem auditáveis por clientes ou revisores

Deployments em produção devem incluir limites de retenção de dados, acesso administrativo autenticado, fontes de listas documentadas e revisão legal para o mercado-alvo.
