"use client";

import { motion } from "framer-motion";
import { ChevronRight, Building2 } from "lucide-react";
import { cn, formatCurrency } from "@/lib/utils";
import { fadeUp } from "@/components/shared";
import type { FinanceStore } from "@/types";

interface StoreWalletCardProps {
  store: FinanceStore;
  currency: string;
  index?: number;
  onClick?: (store: FinanceStore) => void;
}

export function StoreWalletCard({ store, currency, index = 0, onClick }: StoreWalletCardProps) {
  const monogram = store.storeCode.slice(-2).toUpperCase();
  const Element = onClick ? "button" : "div";

  return (
    <motion.div
      {...fadeUp}
      transition={{ ...fadeUp.transition, delay: index * 0.03 }}
    >
      <Element
        type={onClick ? "button" : undefined}
        className={cn(
          "group block w-full rounded-xl border bg-card p-4 text-start shadow-sm transition-colors",
          onClick && "hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-ring"
        )}
        onClick={onClick ? () => onClick(store) : undefined}
      >
        <span className="flex items-center justify-between gap-2">
          <span className="flex min-w-0 items-center gap-2.5">
            <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-lg bg-(--xpay-gold)/10 text-xs font-semibold text-(--chart-2)">
              {monogram}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{store.storeName}</span>
              <span className="block font-mono text-[11px] text-muted-foreground">{store.storeCode} · {currency}</span>
            </span>
          </span>
          {onClick && <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground group-hover:text-primary" />}
        </span>
        <span className="mt-4 grid grid-cols-2 gap-3">
          <span>
            <span className="block text-xs text-muted-foreground">Líquido acumulado</span>
            <span className="mt-0.5 block text-sm font-semibold tabular-nums">{formatCurrency(store.net, currency)}</span>
          </span>
          <span>
            <span className="block text-xs text-muted-foreground">Saldo operacional</span>
            <span className="mt-0.5 block text-sm font-semibold tabular-nums">{formatCurrency(store.operationalBalance, currency)}</span>
          </span>
        </span>
      </Element>
    </motion.div>
  );
}

/** Grid wrapper for Store cards */
export function StoreWalletGrid({
  stores,
  currency,
  loading,
  onStoreClick,
}: {
  stores: FinanceStore[];
  currency: string;
  loading: boolean;
  onStoreClick?: (store: FinanceStore) => void;
}) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-32 rounded-xl bg-muted/30 animate-pulse" />
        ))}
      </div>
    );
  }

  if (stores.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-12 text-center">
        <Building2 className="h-8 w-8 text-muted-foreground/40" />
        <p className="text-sm text-muted-foreground">Nenhuma store encontrada.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
      {stores.map((store, i) => (
        <StoreWalletCard
          key={store.storeId}
          store={store}
          currency={currency}
          index={i}
          onClick={onStoreClick}
        />
      ))}
    </div>
  );
}
