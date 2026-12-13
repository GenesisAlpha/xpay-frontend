# QA visual · Gold & Electric Green

Capturas do build Next em Chromium com dados de demonstração. Os ensaios da landing exercitam o módulo Canvas, o controlo de pausa e retoma, a pausa fora do viewport, o modo de movimento reduzido, a navegação por teclado e os estados do painel DEMO. O fluxo da página pública verifica ausência de pedidos externos.

| Superfície | Desktop | Mobile |
| --- | --- | --- |
| Landing Gold | [1440 × 900](screenshots/landing/1440x900.png) | [390 × 844](screenshots/landing/390x844.png) |
| Referência visual anterior, capturada na versão azul e violeta | [Desktop](screenshots/before/landing-1440x900.png) | [Mobile](screenshots/before/landing-390x844.png) |
| Login | [Desktop](screenshots/auth/login-1440.png) | [Mobile](screenshots/auth/login-390.png) |
| Registo | [Desktop](screenshots/auth/register-details-1440.png) | [Mobile](screenshots/auth/register-details-390.png) |
| Onboarding | [Desktop](screenshots/auth/onboarding-1440.png) | [Mobile](screenshots/auth/onboarding-390.png) |
| Command Center escuro | [Desktop](screenshots/command-center/merchant-1440.png) | [Mobile](screenshots/command-center/merchant-390.png) |
| Command Center claro | [Desktop](screenshots/command-center/merchant-light-1440.png) | [Mobile](screenshots/command-center/merchant-light-390.png) |
| Observer | [Desktop](screenshots/command-center/observer-1440.png) | [Mobile](screenshots/command-center/observer-390.png) |
| Observer vazio | [Desktop](screenshots/command-center/observer-empty-1440.png) | [Mobile](screenshots/command-center/observer-empty-390.png) |
| Orchestrator · simulador de routing | [Desktop](screenshots/command-center/routing-1440.png) | [Mobile](screenshots/command-center/routing-390.png) |
| Tesouraria Admin | [Desktop](screenshots/command-center/treasury-1440.png) | [Mobile](screenshots/command-center/treasury-390.png) |
| Master Admin | [Desktop](screenshots/command-center/admin-1440.png) | [Mobile](screenshots/command-center/admin-390.png) |
| Checkout Gold | [Catálogo checkout](https://github.com/GenesisAlpha/xpay-checkout/blob/mission-003-gold/docs/VISUAL-QA.md) | [Catálogo checkout](https://github.com/GenesisAlpha/xpay-checkout/blob/mission-003-gold/docs/VISUAL-QA.md) |

## Cobertura

- Landing em 1920×1080, 1440×900, 1280×720, 768×1024 e 390×844. Inclui botões, abre/fecha menu, transições dos tabs, ausência de overflow global, rotas de autenticação, suspensão e movimento reduzido.
- Login, registo, primeiro acesso, onboarding e recuperação em 1440 e 390 px. Validação de campos, labels, foco, erros e escolha do armazenamento de sessão.
- Merchant e Master Admin em 1440 e 390 px. Validação de tema claro e escuro, navegação, filtros e estados vazios. Corrigimos o contraste do rótulo da carteira física no tema claro e assegurámos que as regiões com tabelas roláveis podem receber foco por teclado.
- Os ensaios automáticos WCAG 2 A/AA e 2.1 A/AA integram axe-core. Os resultados cobrem os estados testados. Itens de revisão manual, leitores de ecrã e ambientes reais permanecem separados da avaliação automática.
- Checkout hospedado e incorporado em desktop e mobile. A confirmação foi fornecida por fixture e as tentativas nunca alcançaram um gateway real.

## Amostra de performance local

O Chromium local mediu cerca de 1,28 MB em 47 recursos com cache novo por viewport e movimento reduzido. Na amostra do build final sob execução paralela de QA, o maior elemento pintou em aproximadamente 2,82 s a 1440 px e 2,04 s a 390 px, com oito e cinco tarefas longas. Uma passagem de diagnóstico anterior mediu aproximadamente 1,22 s e 1,30 s. A amostra ilustra a variação com concorrência, hardware e cache. Repita `performance.cjs` para comparar versões no mesmo ambiente e use dados da ORBIA quando houver preview.

Reproduza a avaliação pelos [scripts Chromium](../../tests/browser/README.md). Veja também [marca](BRAND-GUIDELINES.md), [movimento](MOTION-SYSTEM.md) e [componentes](COMPONENT-CATALOG.md).
