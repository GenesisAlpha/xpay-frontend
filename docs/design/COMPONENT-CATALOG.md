# Catálogo de componentes Gold & Electric Green

A identidade, as variantes SVG e o espaço de proteção constam das [diretrizes](BRAND-GUIDELINES.md). As cores de marca em `src/app/globals.css` alimentam os tokens semânticos do [sistema de design](../DESIGN-SYSTEM.md). Aplique `bg-background`, `bg-card`, `text-foreground` e os estados semânticos nos componentes. A landing usa uma superfície escura como parte da composição da marca. O Command Center adapta-se à preferência de tema.

| Componente | Localização | Uso, variantes e interação |
| --- | --- | --- |
| XPayLogo | `src/components/brand/XPayLogo.tsx` | Assinatura completa, compacta ou símbolo. Tamanhos sm, md e lg. O tema pode seguir a interface ou ser explícito. Preserve o texto acessível e use animated=false quando o logótipo estiver num alvo que não precisa de interação. |
| Botão, card, badge e alert | `src/components/ui/` | Botão primário para ação principal, outline/ghost para ações secundárias e destructive para remoções. Use label semântico, disabled em estados sem ação e indicação acessível nas transições. Card agrupa dados relacionados. Use badge textual para estado e alert para erros acionáveis. |
| Tabs e tabelas | `src/components/ui/` | Tabs para conjuntos de vistas mutuamente exclusivas e navegação por teclado. Tabelas usam cabeçalhos e alinhamento de valores. Preserve moeda e unidade visíveis. Para colunas numerosas, role o conteúdo da tabela sem deslocar horizontalmente a página. |
| PageHeader e badges de domínio | `src/components/shared/index.tsx`, `badges.tsx` | Reutilize títulos, descrição, ações e rótulos de estado. Combine estado textual com cor e mantenha vazio, indisponível e erro distinguíveis. |
| Seletor de moeda e gráficos | `src/components/shared/finance-currency-selector.tsx`, `charts.tsx` | O filtro determina a moeda da consulta. Mostre moeda, período, fonte e valores tabulares. Não some moedas nem use valores fictícios como fallback para respostas incompletas. |
| AuthFrame, AuthScreen e AuthFormControls | `src/components/auth/` | Formulários progressivos, indicação de validação, primeiro acesso e recuperação. A coluna visual reduz-se no mobile. Preserve labels, foco por etapa e mensagens de falha. |
| MerchantOnboarding | `src/components/onboarding/merchant-onboarding.tsx` | Primeiros passos orientados pelo estado real da conta. Rotule o sandbox e valide o estado retornado pelo backend. |
| DashboardShell | `src/components/dashboard/shell.tsx` | Navegação lateral em ecrãs largos e menu em diálogo em ecrãs estreitos. Atalhos, tema e navegação por perfil. Views usam os dados e permissões do backend. |
| PaymentIntelligenceHero e PaymentIntelligenceDemo | `src/components/landing/` | Hero, fluxo Canvas e dashboard público em abas. Dados locais rotulados DEMO. A interação do hero e os gráficos de demonstração são independentes da API. |
| CheckoutExperience | Repositório Checkout, `src/components/checkout/CheckoutExperience.tsx` | Base do checkout hospedado e incorporado. Métodos e estados autorizados pela API. Usa a identidade Gold como padrão com tema e cor de ação da Store quando válidos. |

## Layouts e temas

- Faça a ordem visual acompanhar a ordem de foco. Nas larguras menores, mantenha a ação principal próxima do conteúdo a que se refere.
- Use Geist Sans em formulários, navegação e conteúdo. Use Geist Mono em IDs, tokens de código e campos de referência. Preserve alturas de linha, contraste em ambos os temas e cifras tabulares para montantes.
- A marca tem variantes SVG horizontais para fundos claros e escuros, símbolo metálico, versões plana e monocromática e emblema. A página inicial também usa `global-network.webp` e uma imagem pública de partilha. Evite esticar ou redesenhar o X com texto.
- O modo claro do checkout ainda respeita o contraste de rótulo da cor personalizada. Rejeite cores inválidas e mantenha os rótulos quando o tema variar.
- Teste estados carregando, vazio, falha, restrito, desativado, seleção, foco e submissão. Mantenha texto explícito nos estados financeiros e no Observer de teste.

## Proveniência, acessibilidade e movimento

Consulte [proveniência e licenças](../../THIRD-PARTY-NOTICES.md), [personalização das animações](MOTION-SYSTEM.md) e [capturas e QA](VISUAL-QA.md). React Bits foi uma referência de estudo. O Canvas foi escrito para XPAY e o bundle não contém ASCII Stream Pro.
