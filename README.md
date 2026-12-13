# XPay.Expert Frontend

Landing, autenticação e Command Center de merchants e administradores. Use Node 20 e Bun 1.4.5. A variável NEXT_PUBLIC_API_URL deve apontar para o backend. Execute bun install --frozen-lockfile, bun run dev, bun run build ou bun start. O desenvolvimento usa a porta 3000. O checkout usa a porta 3001.

A landing inclui uma DEMO isolada com métricas sintéticas. O Command Center autenticado usa a API configurada.

- [Sistema de design](docs/DESIGN-SYSTEM.md)
- [Identidade](docs/design/BRAND-GUIDELINES.md) e [movimento](docs/design/MOTION-SYSTEM.md)
- [Ensaios no navegador](tests/browser/README.md)

O [catálogo de componentes](docs/design/COMPONENT-CATALOG.md) descreve estados, temas e acessibilidade. O [QA visual](docs/design/VISUAL-QA.md) preserva as capturas da implementação e da referência anterior.
