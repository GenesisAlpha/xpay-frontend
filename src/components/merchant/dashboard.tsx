"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  TrendingUp, Wallet as WalletIcon, Send, RefreshCw, ChevronRight,
} from "lucide-react";
import { useFinanceOverview, useFinanceStores } from "@/hooks/queries";
import { PageHeader, ErrorState } from "@/components/shared";
import { FinanceCurrencySelector } from "@/components/shared/finance-currency-selector";
import { useFinanceCurrencyStore } from "@/stores/finance-currency";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn, formatCurrency } from "@/lib/utils";
import { useUi } from "@/stores/ui";
import { StoreWalletGrid } from "@/components/merchant/finance/store-wallet-card";
import { StoreWalletDialog } from "@/components/merchant/finance/store-wallet-dialog";
import { PhysicalWalletMirror } from "@/components/merchant/physical-wallet-mirror";
import type { FinanceOverview, FinanceStore } from "@/types";

function KpiCard({
  label,
  value,
  icon: Icon,
  accent,
  sub,
  onClick,
}: {
  label: string;
  value: string;
  icon: React.ElementType;
  accent: string;
  sub?: string;
  onClick?: () => void;
}) {
  const Element = onClick ? "button" : "div";
  const accentBg: Record<string, string> = {
    emerald: "bg-primary/10 text-primary",
    primary: "bg-primary/10 text-primary",
    violet: "bg-(--xpay-gold)/10 text-(--chart-2)",
  };
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
    >
      <Element
        type={onClick ? "button" : undefined}
        className={cn(
          "flex min-h-[120px] w-full flex-col gap-2 rounded-xl border bg-card p-5 text-start shadow-sm",
          "transition-all duration-200",
          onClick && "cursor-pointer hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-ring"
        )}
        onClick={onClick}
      >
        <span className="flex w-full items-start justify-between">
          <span className="text-sm font-medium text-muted-foreground">{label}</span>
          <span className={cn("rounded-lg p-1.5", accentBg[accent] ?? "")}>
            <Icon aria-hidden="true" className="size-4" />
          </span>
        </span>
        <span className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">{value}</span>
        {sub && <span className="text-xs text-muted-foreground">{sub}</span>}
      </Element>
    </motion.div>
  );
}

function KpiSkeleton() {
  return <div className="min-h-[120px] rounded-xl bg-muted/30 animate-pulse" />;
}

export default function MerchantOverview() {
  const setMerchantView = useUi((s) => s.setMerchantView);
  const financeCurrency = useFinanceCurrencyStore((s) => s.currency);
  const {
    data: overview,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useFinanceOverview(financeCurrency);
  const { data: storesRes, isLoading: storesLoading } = useFinanceStores(financeCurrency);

  const d: FinanceOverview | null = overview ?? null;
  const cur = d?.currency ?? financeCurrency;
  const storesList = storesRes?.stores ?? [];

  const [selectedStore, setSelectedStore] = React.useState<FinanceStore | null>(null);
  const [storeDialogOpen, setStoreDialogOpen] = React.useState(false);

  function handleStoreClick(store: FinanceStore) {
    setSelectedStore(store);
    setStoreDialogOpen(true);
  }

  if (isError) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="Painel" description="Visão consolidada de vendas, wallet e payouts." />
        <ErrorState message="Não foi possível carregar os dados financeiros." onRetry={() => refetch()} />
      </div>
    );
  }

  const todayTx = d?.sales.today.transactions;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Command Center"
        description="Visão consolidada de vendas, wallet e payouts."
        actions={
          <div className="flex items-center gap-2">
            <FinanceCurrencySelector />
            {isFetching && <RefreshCw className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
            <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-1.5">
              <RefreshCw className={cn("h-3.5 w-3.5", isFetching && "animate-spin")} />
              Atualizar
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => <KpiSkeleton key={i} />)
        ) : (
          <>
            <KpiCard
              label="Vendas brutas de hoje"
              value={formatCurrency(d?.sales.today.gross ?? 0, cur)}
              icon={TrendingUp}
              accent="emerald"
              sub={todayTx != null ? `${todayTx} transações` : undefined}
            />
            <KpiCard
              label="Vendas líquidas de hoje"
              value={formatCurrency(d?.sales.today.net ?? 0, cur)}
              icon={TrendingUp}
              accent="emerald"
              sub="Líquido contabilizado das vendas de hoje"
            />
            <KpiCard
              label="Wallet contabilística"
              value={formatCurrency(d?.wallet.balance ?? 0, cur)}
              icon={WalletIcon}
              accent="primary"
              sub="Ledger operacional da moeda selecionada"
              onClick={() => setMerchantView("wallets")}
            />
            <KpiCard
              label="Payouts pagos"
              value={formatCurrency(d?.payouts.paid ?? 0, cur)}
              icon={Send}
              accent="violet"
              sub={`${d?.payouts.paidCount ?? 0} payouts`}
            />
          </>
        )}
      </div>

      <PhysicalWalletMirror />

      <Card className="border-border/60 bg-card/60 p-5 backdrop-blur-xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold">Carteiras por Store</h3>
            <p className="text-xs text-muted-foreground">Dados financeiros contabilísticos associados a cada loja/moeda.</p>
          </div>
        </div>
        <StoreWalletGrid
          stores={storesList}
          currency={cur}
          loading={storesLoading && !storesRes}
          onStoreClick={handleStoreClick}
        />
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        {[
          { view: "finance-releases", title: "Liberações", description: "Calendário de liberações previstas." },
          { view: "finance-payouts", title: "Payouts e saídas", description: "Extratos de pagamentos processados e agendados." },
          { view: "finance-stores", title: "Por Store", description: "Dados financeiros por unidade de venda." },
        ].map(({ view, title, description }) => (
          <button key={view} type="button" onClick={() => setMerchantView(view)}
            className="group flex items-center justify-between gap-2 rounded-xl border bg-card p-5 text-start transition-colors hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-ring">
            <span>
              <span className="block text-sm font-semibold">{title}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{description}</span>
            </span>
            <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground group-hover:text-primary" />
          </button>
        ))}
      </div>

      <StoreWalletDialog
        open={storeDialogOpen}
        onOpenChange={setStoreDialogOpen}
        store={selectedStore}
        currency={cur}
        generatedAt={storesRes?.generatedAt}
      />
    </div>
  );
}
