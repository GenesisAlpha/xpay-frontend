"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BookOpen, CircleAlert, Code2, ExternalLink, KeyRound, ShieldCheck, Store as StoreIcon } from "lucide-react";
import { XPayLogo } from "@/components/brand/XPayLogo";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/stores/auth";
import { useUi } from "@/stores/ui";
import { xpApi } from "@/lib/api/xpApi";

const actionStyle = "h-10 bg-[var(--xpay-lime,#a8f000)] font-semibold text-[#131b0b] hover:bg-[#b6fa38]";
const quietStyle = "h-10 border-[#536557] bg-[#121b15] text-[#f7f8f2] hover:bg-[#24342a] hover:text-white dark:border-[#536557] dark:bg-[#121b15] dark:hover:bg-[#24342a]";

export default function MerchantOnboarding() {
  const user = useAuth((state) => state.user);
  const completeOnboarding = useAuth((state) => state.completeOnboarding);
  const setAppView = useUi((state) => state.setAppView);
  const setMerchantView = useUi((state) => state.setMerchantView);
  const storeStatus = useQuery({
    queryKey: ["onboarding", "stores", user?.id],
    queryFn: () => xpApi.stores.list(),
    enabled: Boolean(user?.id),
    retry: false,
  });
  const sandbox = storeStatus.data?.find((store) => store.storeCode?.startsWith("XPAY-SANDBOX-"));
  const activeSandbox = sandbox?.status === "active" ? sandbox : undefined;

  const goTo = (view: string) => {
    completeOnboarding();
    setMerchantView(view);
    setAppView("merchant");
  };

  return (
    <main lang="pt" className="min-h-svh bg-[radial-gradient(ellipse_at_0%_0%,#3f301e,transparent_46%),radial-gradient(ellipse_at_100%_20%,#1d3827,transparent_54%)] bg-[#080c09] text-[#f7f8f2]">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-10">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#425044] pb-5">
          <XPayLogo variant="full" size="md" />
          <Button type="button" variant="outline" className={quietStyle} onClick={() => goTo("dashboard")}>
            Abrir o painel <ArrowRight aria-hidden="true" />
          </Button>
        </header>

        <section className="grid items-end gap-6 py-10 lg:grid-cols-[1.15fr_.85fr] lg:gap-10 lg:py-16">
          <div>
            <p className="font-mono text-xs tracking-[0.14em] text-[var(--xpay-champagne,#f5d98b)] uppercase">Primeiros passos</p>
            <h1 className="mt-3 max-w-xl text-balance text-4xl font-semibold tracking-[-0.055em] sm:text-6xl">
              {user?.name ? `Boas-vindas, ${user.name.trim().split(/\s+/)[0]}.` : "Boas-vindas à XPAY."}
            </h1>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-[#bac5bd] sm:text-lg">
              Explore o painel, consulte a documentação e confirme o ambiente de testes antes de integrar.
            </p>
          </div>

          <Card className="gap-3 border-[#52684c] bg-[#111c15] p-4 text-[#f7f8f2] sm:p-5">
            <div className="flex items-center gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#233828] text-[var(--xpay-lime,#a8f000)]">
                <StoreIcon aria-hidden="true" className="size-4" />
              </span>
              <h2 className="text-base font-semibold">Ambiente de testes</h2>
            </div>
            <div role="status" className="text-sm leading-relaxed text-[#bac5bd]">
              {storeStatus.isPending ? (
                <p>Consultando as lojas da sua conta…</p>
              ) : storeStatus.isError ? (
                <p><CircleAlert aria-hidden="true" className="me-1 inline size-4 text-[#f5d98b]" />Não foi possível consultar suas lojas.</p>
              ) : activeSandbox ? (
                <p>Loja de testes ativa <code className="break-all text-[var(--xpay-lime,#a8f000)]">{activeSandbox.storeCode}</code>. Confirme as credenciais e os métodos disponíveis antes da integração.</p>
              ) : sandbox ? (
                <p>A loja de testes está cadastrada e precisa estar ativa para iniciar a integração.</p>
              ) : (
                <p>Nenhuma loja de testes foi identificada nesta conta. Você já pode explorar o painel e a documentação.</p>
              )}
            </div>
            {storeStatus.isError && (
              <button type="button" onClick={() => { void storeStatus.refetch(); }} disabled={storeStatus.isFetching}
                className="w-fit rounded-sm text-sm font-medium text-[var(--xpay-lime,#a8f000)] underline-offset-4 hover:underline">
                {storeStatus.isFetching ? "Consultando…" : "Tentar de novo"}
              </button>
            )}
          </Card>
        </section>

        <section aria-labelledby="onboarding-paths" className="grid gap-3 sm:grid-cols-3">
          <h2 id="onboarding-paths" className="sr-only">Próximas etapas</h2>
          <Card className="gap-3 border-[#38483c] bg-[#111715] p-5 text-[#f7f8f2]">
            <StoreIcon aria-hidden="true" className="size-5 text-[var(--xpay-champagne,#f5d98b)]" />
            <h3 className="font-semibold">Confira suas lojas</h3>
            <p className="flex-1 text-sm leading-relaxed text-[#bac5bd]">Veja os ambientes e as configurações vinculadas à sua conta.</p>
            <Button type="button" variant="outline" className={quietStyle} onClick={() => goTo("stores")}>Ver lojas <ArrowRight aria-hidden="true" /></Button>
          </Card>

          <Card className="gap-3 border-[#38483c] bg-[#111715] p-5 text-[#f7f8f2]">
            <Code2 aria-hidden="true" className="size-5 text-[var(--xpay-champagne,#f5d98b)]" />
            <h3 className="font-semibold">Prepare a integração</h3>
            <p className="flex-1 text-sm leading-relaxed text-[#bac5bd]">Consulte os fluxos de checkout e confira o escopo das chaves antes de iniciar os testes.</p>
            {activeSandbox ? (
              <div className="flex flex-wrap gap-2">
                <Button type="button" className={actionStyle} onClick={() => goTo("api-keys")}><KeyRound aria-hidden="true" /> Chaves de API</Button>
                <Button type="button" variant="outline" className={quietStyle} onClick={() => goTo("developers")}><BookOpen aria-hidden="true" /> Guia</Button>
              </div>
            ) : (
              <Button type="button" variant="outline" className={quietStyle} onClick={() => goTo("developers")}>Abrir a documentação <ArrowRight aria-hidden="true" /></Button>
            )}
          </Card>

          <Card className="gap-3 border-[#38483c] bg-[#111715] p-5 text-[#f7f8f2]">
            <ShieldCheck aria-hidden="true" className="size-5 text-[var(--xpay-champagne,#f5d98b)]" />
            <h3 className="font-semibold">Planeje a ativação</h3>
            <p className="flex-1 text-sm leading-relaxed text-[#bac5bd]">O processamento em produção depende de elegibilidade, validação da empresa e aprovação dos provedores.</p>
            <Button asChild variant="outline" className={quietStyle}><a href="/services/dedicated">Conhecer serviços <ExternalLink aria-hidden="true" /></a></Button>
          </Card>
        </section>
      </div>
    </main>
  );
}
