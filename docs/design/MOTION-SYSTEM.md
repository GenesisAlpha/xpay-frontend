# Sistema de movimento XPAY

XPayFinancialDataStream é Canvas 2D original. As trajetórias em leque descem em direção ao painel DEMO. O texto usa a sequência ABCEGKRSXZ0235689 e a frase XPay Solutions For Your Business. Gradientes radiais desenham feixes que acompanham as linhas. O cursor eleva discretamente o fluxo próximo e nenhum dado de pagamentos é consumido.

O módulo é carregado no navegador ao aproximar-se do viewport. A animação é atualizada a até 24 quadros por segundo. O DPR máximo é 1,5 no desktop e 1,25 em ecrãs estreitos. O número de linhas diminui no mobile. ResizeObserver reajusta a resolução. IntersectionObserver e visibilitychange suspendem os quadros. A desmontagem cancela o quadro e remove os observadores e listeners.

O globo, o símbolo e o painel são independentes da animação. O botão pausa e retoma o Canvas. A preferência de movimento reduzido mostra uma imagem estática do fluxo onde Canvas estiver disponível e oculta o controlo de pausa. O símbolo também reduz a animação de hover. O método de movimento segue o adendo escrito. O vídeo ASCII de referência não estava disponível para comparação.

A página não utiliza WebGL. A análise de GradientASCII, ASCIIText, FloatingLines, LaserFlow, Strands, GridScan, DarkVeil, MetallicPaint, LightTunnel e LogoLoop no fork React Bits orientou a avaliação de composição, visibilidade e custo. O código da animação foi implementado para XPAY.
