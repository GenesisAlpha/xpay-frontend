"use client";

import * as React from "react";
import { motion, AnimatePresence } from "motion/react";
import { useTheme } from "next-themes";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Menu,
  Moon,
  Sun,
  X,
  Lock,
  ShieldCheck,
  Terminal,
  Webhook,
  Layers,
  Database,
  ScanEye, Network, Link2, PanelsTopLeft, Sparkles, KeyRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useUi } from "@/stores/ui";
import { XPayLogo } from "@/components/brand/XPayLogo";
import { PaymentIntelligenceHero } from "@/components/landing/payment-intelligence-hero";
import { LanguageSwitcher } from "@/components/shared/language-switcher";
import { sdkSnippets } from "@/lib/sdk-snippets";
import { CONTACTS } from "@/config/contacts";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const EASE_ARCH: [number, number, number, number] = [0.16, 1, 0.3, 1];

const NAV_ITEMS = [
  { label: "Demo", href: "#demo" },
  { label: "Soluções", href: "#solutions" },
  { label: "Métodos", href: "#methods" },
  { label: "Developers", href: "#developers" },
  { label: "Segurança", href: "#security" },
  { label: "Marketplace", href: "/services" },
  { label: "Suporte", href: "/support" },
] as const;

const SOLUTIONS = [
  { name: "Observer", icon: ScanEye, detail: "Compare a origem, o valor e o estado de cada transação na demonstração.", href: "#demo" },
  { name: "Orchestrator", icon: Network, detail: "Veja como a escolha de uma rota depende da loja, do método e da moeda.", href: "#architecture" },
  { name: "Smart Checkout", icon: PanelsTopLeft, detail: "Integre uma página de pagamento hospedada ou incorpore o checkout no seu site.", href: "/doc/checkout" },
  { name: "Payment Links", icon: Link2, detail: "Crie links para uma loja, com valor definido ou escolhido pelo cliente.", href: "/?auth=login" },
  { name: "Free Access & Licenses", icon: KeyRound, detail: "Comece com o acesso Free. Consulte as licenças e os recursos disponíveis por loja.", href: "/?auth=register" },
  { name: "XpIA", icon: Sparkles, detail: "Consulte o guia de integração e os limites do assistente de suporte.", href: "/doc/ai" },
];

const ORCHESTRATION_STAGES = [
  {
    step: "01",
    id: "checkout",
    title: "Checkout Session",
    subtitle: "POST /api/v1/checkout/session",
    badge: "201 Created",
    icon: Terminal,
    description:
      "O seu servidor envia o valor em unidades mínimas e a moeda. A chave de API identifica a loja. O XPAY retorna a URL hospedada em checkout.xpay.expert.",
    payload: `{
  "success": true,
  "data": {
    "sessionId": "demo_session_1043",
    "checkoutUrl": "https://checkout.xpay.expert/pay/demo_session_1043",
    "storeCode": "demo",
    "reference": "demo_order_1043",
    "expiresAt": "2026-12-13T23:59:00.000Z"
  }
}`,
  },
  {
    step: "02",
    id: "orchestrator",
    title: "XPAY Orchestrator",
    subtitle: "Routing & Idempotency Engine",
    badge: "Isolated Store",
    icon: Layers,
    description:
      "Validação multi-tenant por Merchant e Store, deduplicação por chave de idempotência e seleção automática dos métodos autorizados.",
    payload: `{
  "storeCode": "main",
  "idempotencyKey": "demo_order_1043",
  "allowedMethods": ["card"],
  "environment": "demo"
}`,
  },
  {
    step: "03",
    id: "provider",
    title: "Provider Execution",
    subtitle: "Provider Adapter",
    badge: "Exemplo",
    icon: ShieldCheck,
    description:
      "O adaptador usa as credenciais guardadas no cofre para solicitar a operação e receber o estado do provedor.",
    payload: `{
  "provider": "demo_provider_a",
  "mode": "demo",
  "paymentMethod": "card",
  "currency": "EUR",
  "providerStatus": "succeeded"
}`,
  },
  {
    step: "04",
    id: "webhook",
    title: "HMAC Webhook",
    subtitle: "Signed Event Delivery",
    badge: "HMAC-SHA256",
    icon: Webhook,
    description:
      "Valide o cabeçalho x-xpay-signature sobre o corpo original do evento antes de atualizar o pedido.",
    payload: `{
  "event": "payment.succeeded",
  "transaction_id": "demo_tx_1043",
  "merchant_reference": "demo_order_1043",
  "amount": 4990,
  "currency": "EUR"
}`,
  },
  {
    step: "05",
    id: "ledger",
    title: "Multi-Currency Ledger",
    subtitle: "Wallet & Settlement Entry",
    badge: "Exemplo",
    icon: Database,
    description:
      "O registro financeiro acompanha o valor e a moeda. A disponibilidade de saldo depende da liquidação.",
    payload: `{
  "walletCurrency": "EUR",
  "entryType": "CREDIT",
  "grossAmount": 49.90,
  "status": "pending_settlement"
}`,
  },
] as const;

const PAYMENT_RAILS = [
  {
    name: "Cartões (Visa, Mastercard, Amex)",
    region: "Global",
    currencies: "EUR · USD · GBP · BRL",
    logo: "/payment-logos/visa.svg",
    secondaryLogo: "/payment-logos/mastercard.svg",
  },
  {
    name: "MB WAY",
    region: "Portugal",
    currencies: "EUR",
    logo: "/brands/mbway.svg",
    darkLogo: "/brands/mbway-dark.svg",
  },
  {
    name: "Multibanco",
    region: "Portugal",
    currencies: "EUR",
    logo: "/payment-logos/multibanco.svg",
  },
  {
    name: "Bizum",
    region: "Espanha",
    currencies: "EUR",
    logo: "/brands/bizum.svg",
  },
  {
    name: "Apple Pay",
    region: "Global",
    currencies: "EUR · USD · GBP",
    logo: "/payment-logos/apple-pay.svg",
  },
  {
    name: "PIX",
    region: "Brasil",
    currencies: "BRL",
    logo: "/payment-logos/pix.svg",
  },
];

const SECURITY_CONTROLS = [
  {
    code: "SEC-01",
    title: "Cofre Criptografado AES-256-GCM",
    detail:
      "Use o cofre de credenciais para proteger as chaves de provedores. Mantenha os segredos no servidor.",
  },
  {
    code: "SEC-02",
    title: "Isolamento Multi-Tenant por Merchant & Store",
    detail:
      "Cada loja opera com escopo isolado de transações, wallets, webhooks e regras de roteamento. Contas merchant recebem HTTP 403 em rotas administrativas.",
  },
  {
    code: "SEC-03",
    title: "Assinatura Criptográfica HMAC-SHA256",
    detail:
      "Valide o corpo original e a assinatura de cada notificação. Registe os eventos processados para evitar operações duplicadas.",
  },
  {
    code: "SEC-04",
    title: "Controle de acesso e limites de requisições",
    detail:
      "Autenticação JWT com perfis ADMIN/MERCHANT, proteção contra força bruta (HTTP 429) e troca obrigatória de senha no primeiro acesso.",
  },
] as const;

const CODE_LANGS: { id: keyof typeof sdkSnippets; label: string }[] = [
  { id: "curl", label: "cURL" },
  { id: "node", label: "Node.js" },
  { id: "python", label: "Python" },
  { id: "php", label: "PHP" },
  { id: "go", label: "Go" },
];

export default function LandingPage() {
  const setAppView = useUi((s) => s.setAppView);
  const { resolvedTheme, setTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [activeLang, setActiveLang] = React.useState<keyof typeof sdkSnippets>("curl");
  const [copied, setCopied] = React.useState(false);

  const currentSnippet = sdkSnippets[activeLang] || sdkSnippets.curl;

  const handleCopySnippet = () => {
    if (typeof navigator === "undefined" || !navigator.clipboard) return;
    navigator.clipboard.writeText(currentSnippet).then(
      () => {
        setCopied(true);
        toast.success("Código copiado");
        window.setTimeout(() => setCopied(false), 1800);
      },
      () => toast.error("Não foi possível copiar")
    );
  };

  return (
    <div lang="pt" className="min-h-screen bg-background font-sans text-foreground selection:bg-primary/20">
      {/* Top Architectural Navigation */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-md">
        <div className="mx-auto flex h-[68px] w-[91%] max-w-[1296px] items-center justify-between min-[1051px]:w-[87%] lg:h-[78px]">
          <a href="#top" className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md">
            <XPayLogo variant="full" size="md" className="max-[380px]:[&>span]:text-lg max-[380px]:[&>img]:w-8" />
          </a>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Navegação principal">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.label}
                href={item.href}
                className="rounded-md px-2 py-2 text-[13px] font-medium text-foreground/80 transition-colors hover:text-primary xl:px-3 xl:text-sm"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-2 lg:flex">
            <LanguageSwitcher />
            {resolvedTheme && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
                aria-label="Alternar tema"
                className="h-9 w-9"
              >
                {resolvedTheme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </Button>
            )}
            <Button variant="ghost" onClick={() => setAppView("login")}>Entrar</Button>
            <Button onClick={() => setAppView("register")} className="h-10 rounded-[10px] px-4 font-semibold">
              Criar conta <ArrowRight aria-hidden />
            </Button>
          </div>

          <div className="flex items-center gap-1 lg:hidden">
            <Button size="sm" variant="ghost" onClick={() => setAppView("login")}>Entrar</Button>
            {resolvedTheme && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
                aria-label="Alternar tema"
              >
                {resolvedTheme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? "Fechar menu" : "Abrir menu"}
              aria-expanded={mobileMenuOpen}
              aria-controls={mobileMenuOpen ? "mobile-landing-navigation" : undefined}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              id="mobile-landing-navigation"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: EASE_ARCH }}
              className="overflow-hidden border-t border-border bg-card lg:hidden"
            >
              <div className="flex flex-col gap-1 px-4 py-4">
                <LanguageSwitcher variant="full" />
                {NAV_ITEMS.map((item) => (
                  <a
                    key={item.label}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-md px-3 py-2 text-sm font-medium text-foreground hover:bg-muted"
                  >
                    {item.label}
                  </a>
                ))}
                <div className="mt-3 flex flex-col gap-2 border-t border-border pt-3">
                  <Button onClick={() => setAppView("register")}>Criar conta</Button>
                  <Button variant="outline"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setAppView("login");
                    }}

                  >
                    Acessar Console
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main id="top">
        <PaymentIntelligenceHero />
        <section id="solutions" className="scroll-mt-20 border-b border-border bg-card py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-primary">Soluções XPAY</p>
            <h2 lang="en" className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">XPay Solutions For Your Business</h2>
            <div className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {SOLUTIONS.map(({ name, icon: Icon, detail, href }) => (
                <a key={name} href={href} className="group border-t border-border pt-6 hover:border-primary">
                  <span className="flex items-center gap-3 text-lg font-semibold">
                    <Icon size={21} aria-hidden className="text-chart-2" />{name}
                    <ArrowUpRight aria-hidden size={17} className="ml-auto text-muted-foreground group-hover:text-primary" />
                  </span>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{detail}</p>
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* Interactive Payment Orchestration Lifecycle */}
        <section id="architecture" className="scroll-mt-16 border-b border-border bg-background py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-primary">
                Arquitetura de orquestração
              </p>
              <h2 className="mt-2 text-balance text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Ciclo completo do pagamento, do checkout ao ledger.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                DEMO · Os exemplos usam dados sintéticos. Os estados apresentados são ilustrativos.
              </p>
            </div>

            <Tabs defaultValue="checkout" orientation="vertical" className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
              <TabsList className="h-auto w-full flex-col items-stretch gap-2 bg-transparent p-0 lg:col-span-5" aria-label="Etapas de orquestração">
                {ORCHESTRATION_STAGES.map((stage) => {
                  const Icon = stage.icon;
                  return (
                    <TabsTrigger
                      key={stage.id}
                      value={stage.id}
                      className="group h-auto w-full min-w-0 flex-none items-start justify-start gap-3.5 rounded-lg border border-border bg-card/50 px-4 py-3.5 text-left transition-colors hover:bg-card data-[state=active]:border-primary/50 data-[state=active]:bg-card dark:data-[state=active]:border-primary/50 dark:data-[state=active]:bg-card"
                    >
                      <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-muted font-mono text-xs font-semibold text-muted-foreground group-data-[state=active]:border-primary/30 group-data-[state=active]:bg-primary/10 group-data-[state=active]:text-primary dark:group-data-[state=active]:text-[var(--xpay-champagne)]">
                        {stage.step}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-foreground">{stage.title}</span>
                          <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground group-data-[state=active]:text-primary dark:group-data-[state=active]:text-[var(--xpay-champagne)]" />
                        </span>
                        <span className="mt-0.5 block truncate font-mono text-[11px] text-muted-foreground">
                          {stage.subtitle}
                        </span>
                      </span>
                    </TabsTrigger>
                  );
                })}
              </TabsList>

              {ORCHESTRATION_STAGES.map((stage) => (
                <TabsContent key={stage.id} value={stage.id} className="min-w-0 focus-visible:ring-2 focus-visible:ring-ring lg:col-span-7">
                  <div className="flex h-full flex-col overflow-hidden rounded-lg border border-border bg-card shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-5 py-3">
                      <span className="font-mono text-xs text-foreground">{stage.subtitle}</span>
                      <span className="rounded border border-primary/25 bg-primary/10 px-2 py-0.5 font-mono text-[11px] font-medium text-primary">
                        {stage.badge}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                      <div>
                        <h3 className="text-base font-semibold text-foreground">{stage.title}</h3>
                        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{stage.description}</p>
                      </div>
                      <div className="mt-6 overflow-x-auto rounded-lg border border-neutral-800 bg-neutral-950 p-4 focus-visible:ring-2 focus-visible:ring-ring" role="region" aria-label={`Exemplo JSON da etapa ${stage.title}`} tabIndex={0}>
                        <pre className="font-mono text-xs leading-relaxed text-neutral-200"><code>{stage.payload}</code></pre>
                      </div>
                    </div>
                  </div>
                </TabsContent>
              ))}
            </Tabs>
          </div>
        </section>

        {/* Honest Payment Methods Matrix */}
        <section id="methods" className="scroll-mt-16 border-b border-border bg-card py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="max-w-2xl">
                <p className="font-mono text-xs font-semibold uppercase tracking-wider text-primary">
                  Cobertura de pagamento
                </p>
                <h2 className="mt-2 text-balance text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                  Métodos de pagamento por mercado.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                  A lista reúne exemplos por mercado. A disponibilidade de cada método depende do provedor, da configuração da loja e da moeda da sessão.
                </p>
              </div>
            </div>

            <div className="mt-10 overflow-hidden rounded-lg border border-border">
              <div className="hidden grid-cols-12 border-b border-border bg-muted/50 px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground sm:grid">
                <div className="col-span-6">Método</div>
                <div className="col-span-3">Região</div>
                <div className="col-span-3">Moedas</div>
              </div>

              <div className="divide-y divide-border bg-card">
                {PAYMENT_RAILS.map((rail) => (
                  <div
                    key={rail.name}
                    className="grid grid-cols-1 items-center gap-3 px-5 py-4 sm:grid-cols-12"
                  >
                    <div className="flex items-center gap-3 sm:col-span-6">
                      <div className="flex h-9 min-w-[68px] items-center justify-center gap-1.5 rounded-md border border-border bg-white px-2.5 dark:bg-neutral-900">
                        <img
                          src={rail.logo}
                          alt={rail.name}
                          className={cn(
                            "h-4 w-auto max-w-[54px] object-contain",
                            rail.darkLogo && "dark:hidden"
                          )}
                          draggable={false}
                        />
                        {rail.darkLogo && (
                          <img
                            src={rail.darkLogo}
                            alt={rail.name}
                            className="hidden h-4 w-auto max-w-[54px] object-contain dark:block"
                            draggable={false}
                          />
                        )}
                        {rail.secondaryLogo && (
                          <img
                            src={rail.secondaryLogo}
                            alt=""
                            aria-hidden
                            className="h-4 w-auto max-w-[34px] object-contain"
                            draggable={false}
                          />
                        )}
                      </div>
                      <span className="text-sm font-medium text-foreground">{rail.name}</span>
                    </div>

                    <div className="text-xs text-muted-foreground sm:col-span-3 sm:text-sm">
                      {rail.region}
                    </div>

                    <div className="font-mono text-xs text-muted-foreground sm:col-span-3">
                      {rail.currencies}
                    </div>

                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Developer Experience */}
        <section id="developers" className="scroll-mt-16 border-b border-border bg-background py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-5">
                <p className="font-mono text-xs font-semibold uppercase tracking-wider text-primary">
                  Developers
                </p>
                <h2 className="mt-2 text-balance text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                  Uma API para integrar pagamentos.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                  Crie uma sessão de checkout no servidor. O exemplo usa uma chave de teste da loja e 4200 cêntimos de euro. Defina XPAY_API_URL com a base da API, incluindo /api/v1.
                </p>

                <div className="mt-6 space-y-3 border-t border-border pt-6 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Base URL</span>
                    <code className="font-mono text-xs text-foreground">
                      https://api.xpay.expert/api/v1
                    </code>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Checkout URL</span>
                    <code className="font-mono text-xs text-foreground">
                      https://checkout.xpay.expert
                    </code>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Formato</span>
                    <code className="font-mono text-xs text-foreground">JSON · UTF-8</code>
                  </div>
                </div>

                <div className="mt-7 flex flex-wrap gap-3">
                  <Button asChild variant="outline" className="gap-1.5">
                    <a href="/doc">
                      Explorar Documentação
                      <ArrowUpRight className="h-4 w-4" />
                    </a>
                  </Button>
                  <Button asChild variant="ghost" className="gap-1.5">
                    <a href="/doc/checkout">Guia de Checkout</a>
                  </Button>
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="overflow-hidden rounded-lg border border-neutral-800 bg-neutral-950 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-800 px-4 py-2.5">
                    <div className="flex items-center gap-1">
                      {CODE_LANGS.map((lang) => (
                        <button
                          key={lang.id}
                          type="button"
                          onClick={() => setActiveLang(lang.id)}
                          aria-pressed={activeLang === lang.id}
                          className={cn(
                            "rounded-md px-2.5 py-1 font-mono text-xs transition-colors",
                            activeLang === lang.id
                              ? "bg-primary/15 text-lime-300"
                              : "text-neutral-400 hover:text-neutral-200"
                          )}
                        >
                          {lang.label}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={handleCopySnippet}
                      className="inline-flex items-center gap-1.5 rounded-md border border-neutral-700 px-2.5 py-1 font-mono text-[11px] text-neutral-300 transition hover:border-neutral-500 hover:text-white"
                    >
                      {copied ? <Check className="h-3.5 w-3.5 text-lime-300" /> : <Copy className="h-3.5 w-3.5" />}
                      {copied ? "Copiado" : "Copiar"}
                    </button>
                  </div>
                  <div className="overflow-x-auto p-5 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring" role="region" aria-label="Exemplo de integração" tabIndex={0}>
                    <pre className="font-mono text-xs leading-relaxed text-neutral-200">
                      <code>{currentSnippet}</code>
                    </pre>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Security & Institutional Trust */}
        <section id="security" className="scroll-mt-16 border-b border-border bg-card py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-primary">
                Segurança e isolamento
              </p>
              <h2 className="mt-2 text-balance text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Controles de engenharia aplicados em cada camada.
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-2">
              {SECURITY_CONTROLS.map((ctrl) => (
                <div key={ctrl.code} className="bg-card p-6 sm:p-8">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-primary">
                      {ctrl.code}
                    </span>
                    <Lock className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <h3 className="mt-3 text-base font-semibold text-foreground">{ctrl.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {ctrl.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Direct Operational CTA */}
        <section className="bg-background py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col items-start justify-between gap-6 rounded-xl border border-border bg-card p-8 sm:flex-row sm:items-center sm:p-10">
              <div className="max-w-xl">
                <h2 className="text-balance text-2xl font-semibold tracking-tight text-foreground">
                  Pronto para operar na infraestrutura XPAY?
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Acesse o console merchant para gerenciar lojas, chaves de API, webhooks e liquidações, ou fale com nossa equipe técnica.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Button size="lg" onClick={() => setAppView("login")} className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90">
                  Entrar no Console
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <a href="/support">Falar com Suporte</a>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Clean Architectural Footer */}
      <footer className="border-t border-border bg-card">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-4 py-10 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex flex-col gap-2">
            <XPayLogo variant="full" size="sm" />
            <p className="text-xs text-muted-foreground">
              © 2026 XPay Expert · Modern Financial Infrastructure
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-muted-foreground">
            <a href="/doc" className="hover:text-foreground">
              Documentação
            </a>
            <a href="/support" className="hover:text-foreground">
              Suporte
            </a>
            <a href="/admin" className="hover:text-foreground">
              Admin
            </a>
            <a href={CONTACTS.email.url} className="hover:text-foreground">
              {CONTACTS.email.address}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
