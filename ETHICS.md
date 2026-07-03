# Ethics and Acceptable Use

CF-CloakFree is a portfolio implementation of edge traffic filtering. It is intended for legitimate anti-fraud, bot reduction, campaign quality analysis, and security learning.

Do not use this project to:

- mislead ad platform reviewers;
- hide prohibited products or claims;
- evade platform policies;
- fingerprint users beyond what is necessary for security;
- store raw IP addresses or sensitive identifiers without a lawful basis.

Recommended legitimate uses:

- route obvious bot, proxy, datacenter, or test traffic to a neutral Safe Page;
- protect landing pages from scraping and automated abuse;
- measure ad click quality by region, user-agent class, and behavioral signals;
- document all filtering rules so a client or reviewer can audit them.

Production deployments should include clear data retention limits, authenticated admin access, documented list sources, and a legal/compliance review for the target market.
