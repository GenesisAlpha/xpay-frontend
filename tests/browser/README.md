# Ensaios da demonstração pública

Execute com o frontend local e um Chromium disponível. O fluxo do painel usa apenas dados sintéticos e rejeita requisições externas. A suíte de acessibilidade verifica as três abas em dois tamanhos. Defina `XPAY_FRONTEND_URL`, `CHROMIUM_PATH` e `XPAY_CAPTURE_DIR` para personalizar a execução.

```sh
npm install --prefix tests/browser --no-save --package-lock=false playwright-core@1.66.0 axe-core@4.14.1
node tests/browser/landing.cjs
node tests/browser/accessibility.cjs
```
