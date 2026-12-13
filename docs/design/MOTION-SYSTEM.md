# Sistema de movimento XPAY

XPayFinancialDataStream é Canvas 2D original. As trajetórias em leque descem em direção ao painel DEMO. O texto usa a sequência ABCEGKRSXZ0235689 e a frase XPay Solutions For Your Business. Gradientes radiais desenham feixes que acompanham as linhas. O cursor eleva discretamente o fluxo próximo e nenhum dado de pagamentos é consumido.

O módulo é carregado no navegador ao aproximar-se do viewport. A animação é atualizada a até 24 quadros por segundo. O DPR máximo é 1,5 no desktop e 1,25 em ecrãs estreitos. O número de linhas diminui no mobile. ResizeObserver reajusta a resolução. IntersectionObserver e visibilitychange suspendem os quadros. A desmontagem cancela o quadro e remove os observadores e listeners.

O globo, o símbolo e o painel são independentes da animação. O botão pausa e retoma o Canvas. A preferência de movimento reduzido mostra uma imagem estática do fluxo onde Canvas estiver disponível e oculta o controlo de pausa. O símbolo também reduz a animação de hover. O método de movimento segue o adendo escrito. O vídeo ASCII de referência não estava disponível para comparação.

A página não utiliza WebGL. A análise de GradientASCII, ASCIIText, FloatingLines, LaserFlow, Strands, GridScan, DarkVeil, MetallicPaint, LightTunnel e LogoLoop no fork React Bits orientou a avaliação de composição, visibilidade e custo. O código da animação foi implementado para XPAY.

## Personalizar o movimento

| Efeito | Onde alterar | O que verificar |
| --- | --- | --- |
| Assinatura no hover | Regras `xpay-mark-motion` no fim de `src/app/globals.css`. Ajuste duração, perspetiva e altura do brilho. O componente XPayLogo aceita `animated={false}`. | Mantenha a media query de movimento reduzido. O símbolo e o nome continuam legíveis sem transformar o SVG. |
| Fluxos, densidade e velocidade | `src/components/landing/ascii-stream-canvas.tsx`. Altere `CHARACTERS`, `MOTTO`, `count`, espaçamento, curva `y(x)` e velocidades do `spark` e do `offset`. As cores vêm dos tokens Gold, Lime e Champagne. | Repita pausa/retoma, seleção dos tabs, scroll fora do viewport e movimento reduzido. Compare o custo em 390 px e 1440 px. Mantenha limites de FPS e DPR e a suspensão quando invisível. |
| Brilho, composição e profundidade do hero | `src/components/landing/hero.module.css`. Ajuste os gradientes e a relação entre globo, símbolo e Canvas dentro dos breakpoints existentes. O SVG do símbolo controla as duas fitas e o efeito metálico. | Preserve texto, alvos de interação e contraste no desktop e mobile. O globo estático e o símbolo continuam presentes se Canvas estiver indisponível. |
| Entrada e saída de menus e diálogos | Componentes em `src/components/ui/` e configuração global em `src/providers/app-providers.tsx`. Use os estados data-state e a preferência do utilizador para transições de layout. | Confira abertura por teclado, Escape, foco devolvido ao acionador e ausência de deslocamento horizontal. |
| Variações de cor no checkout | `src/lib/checkout-theme.ts` no Checkout. Use `merchantButtonStyle` e os tokens locais. Alterações de cor não devem alterar a lógica de seleção ou confirmação. | Teste tema escuro e claro, sem depender só da cor para identificar erro, seleção e pagamento confirmado. |
