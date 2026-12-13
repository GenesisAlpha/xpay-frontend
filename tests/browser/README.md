# Ensaios da demonstração pública

Execute com o frontend local e um Chromium disponível. O fluxo do painel usa apenas dados sintéticos e rejeita requisições externas. A suíte de acessibilidade verifica as três abas em dois tamanhos. Defina `XPAY_FRONTEND_URL`, `CHROMIUM_PATH` e `XPAY_CAPTURE_DIR` para personalizar a execução.

```sh
npm install --prefix tests/browser --no-save --package-lock=false playwright-core@1.66.0 axe-core@4.14.1
node tests/browser/landing.cjs
node tests/browser/accessibility.cjs
```

## Autenticação e Command Center

Execute também `node tests/browser/auth.cjs` e `node tests/browser/command-center.cjs` contra o build local. Os fixtures substituem os endpoints do navegador. Os fluxos verificam registo, login, recuperação, onboarding, navegação, tema claro e escuro, Observer sintético, simulador de routing e Master Admin. O teste do painel considera as operações de leitura e bloqueia pedidos externos. A API observada em staging e produção requer validação separada.

`node tests/browser/performance.cjs` regista uma amostra local de recursos e tempos de carregamento da landing, com movimento reduzido. O teste verifica que o hero e o fluxo ficam disponíveis sem recursos externos. Os tempos variam com o ambiente e servem como diagnóstico, não como SLAs de produção.
