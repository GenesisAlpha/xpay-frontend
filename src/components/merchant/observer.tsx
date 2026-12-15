"use client";

import { useQuery } from "@tanstack/react-query";
import { Eye, RefreshCw, ShieldAlert } from "lucide-react";
import { PageHeader } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { requestData } from "@/lib/api/client";

type ObserverStore = {
  id: string;
  storeCode: string;
  name: string;
};

type ObserverCurrencyBucket = {
  currency: string;
  grossVolume: number;
  externalFees: number;
  externalNetVolume: number;
  availableExternally: number;
  pendingExternally: number;
  count: number;
};

type ObserverTransaction = {
  id: string;
  storeId: string | null;
  providerId: string | null;
  reference: string;
  amount: string | number;
  fee: string | number;
  currency: string;
  status: string;
  customerEmail: string | null;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
};

type ObserverLiveSummary = {
  stores: ObserverStore[];
  byCurrency: ObserverCurrencyBucket[];
  recentTransactions: ObserverTransaction[];
};

function fmtCurrency(value: number, currency: string) {
  try {
    return new Intl.NumberFormat("pt-PT", {
      style: "currency",
      currency: currency.toUpperCase(),
    }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency.toUpperCase()}`;
  }
}

export default function ObserverPage() {
  const summaryQuery = useQuery({
    queryKey: ["observer-live-summary"],
    queryFn: () => requestData<ObserverLiveSummary>({ url: "observer/live-summary" }),
    retry: 1,
  });

  const data = summaryQuery.data;
  const stores = data?.stores ?? [];
  const buckets = data?.byCurrency ?? [];
  const transactions = data?.recentTransactions ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageHeader
          title="Observer · Carteira Analítica"
          description="Monitorização em tempo real de entradas externas associadas às suas Stores em modo OBSERVER."
        />
        <Button
          variant="outline"
          size="sm"
          onClick={() => void summaryQuery.refetch()}
          disabled={summaryQuery.isFetching}
        >
          <RefreshCw className={`mr-2 h-4 w-4 ${summaryQuery.isFetching ? "animate-spin" : ""}`} />
          Atualizar
        </Button>
      </div>

      <Card className="border-amber-500/30 bg-amber-500/5 p-4">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <div className="text-sm">
            <p className="font-semibold text-foreground">
              Separação Contabilística Observer vs. Payout XPAY
            </p>
            <p className="mt-1 text-muted-foreground">
              Estes valores refletem entradas observadas na conta externa do provider e servem apenas
              para reconciliação e leitura analítica. <strong>Não</strong> representam fundos em
              custódia nem saldo disponível para payout na wallet Orchestrator da XPAY.
            </p>
          </div>
        </div>
      </Card>

      {summaryQuery.isLoading ? (
        <Card className="p-6 text-sm text-muted-foreground">
          A carregar carteira analítica Observer...
        </Card>
      ) : summaryQuery.isError ? (
        <Card className="p-6 text-sm text-red-400">
          Não foi possível carregar os dados do Observer. Tente atualizar novamente.
        </Card>
      ) : stores.length === 0 ? (
        <Card className="p-6 text-sm text-muted-foreground">
          Esta conta não possui Stores ativas em modo OBSERVER. As suas operações orquestradas
          continuam disponíveis em Pagamentos e Wallets.
        </Card>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Eye className="h-4 w-4 text-primary" />
            <span>Stores Observer ativas:</span>
            {stores.map((s) => (
              <span
                key={s.id}
                className="rounded-full border border-border bg-card px-2.5 py-0.5 font-medium text-foreground"
              >
                {s.name} ({s.storeCode})
              </span>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {buckets.length === 0 ? (
              <Card className="col-span-full p-6 text-sm text-muted-foreground">
                Ainda não existem entradas confirmadas registadas no Observer.
              </Card>
            ) : (
              buckets.map((b) => (
                <div key={b.currency} className="contents">
                  <Card className="p-4">
                    <p className="text-xs text-muted-foreground">
                      Volume Bruto Observado ({b.currency})
                    </p>
                    <p className="mt-1 text-2xl font-semibold">
                      {fmtCurrency(b.grossVolume, b.currency)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {b.count} pagamento(s) confirmado(s)
                    </p>
                  </Card>

                  <Card className="p-4">
                    <p className="text-xs text-muted-foreground">
                      Líquido Externo ({b.currency})
                    </p>
                    <p className="mt-1 text-2xl font-semibold text-emerald-400">
                      {fmtCurrency(b.externalNetVolume, b.currency)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Taxas externas: {fmtCurrency(b.externalFees, b.currency)}
                    </p>
                  </Card>

                  <Card className="p-4">
                    <p className="text-xs text-muted-foreground">
                      Disponível no Provider ({b.currency})
                    </p>
                    <p className="mt-1 text-2xl font-semibold">
                      {fmtCurrency(b.availableExternally, b.currency)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Liquidação externa concluída
                    </p>
                  </Card>

                  <Card className="p-4">
                    <p className="text-xs text-muted-foreground">
                      Pendente no Provider ({b.currency})
                    </p>
                    <p className="mt-1 text-2xl font-semibold text-amber-400">
                      {fmtCurrency(b.pendingExternally, b.currency)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      A aguardar data de disponibilização
                    </p>
                  </Card>
                </div>
              ))
            )}
          </div>

          <Card className="overflow-hidden">
            <div className="border-b border-border px-4 py-3">
              <h2 className="text-sm font-semibold">Entradas Observadas Recentes</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-muted/30 text-xs text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2.5">Data</th>
                    <th className="px-4 py-2.5">Referência / Provider</th>
                    <th className="px-4 py-2.5">Origem / Campanha</th>
                    <th className="px-4 py-2.5">Bruto</th>
                    <th className="px-4 py-2.5">Líquido Externo</th>
                    <th className="px-4 py-2.5">Disponibilização</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {transactions.map((tx) => {
                    const meta = (tx.metadata ?? {}) as Record<string, unknown>;
                    const gross = Number(tx.amount);
                    const extNet =
                      typeof meta.externalNet === "number" ? meta.externalNet : gross;
                    const availIso =
                      typeof meta.availableOn === "string" ? meta.availableOn : null;
                    const origin =
                      typeof meta.campaignSlug === "string"
                        ? meta.campaignSlug
                        : typeof meta.observerStoreCode === "string"
                          ? meta.observerStoreCode
                          : "Observer";

                    return (
                      <tr key={tx.id} className="hover:bg-muted/20">
                        <td className="whitespace-nowrap px-4 py-2.5 text-xs text-muted-foreground">
                          {new Date(tx.createdAt).toLocaleString("pt-PT")}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-xs">
                          {tx.providerId ?? tx.reference}
                        </td>
                        <td className="px-4 py-2.5 text-xs">
                          <span className="rounded bg-primary/10 px-2 py-0.5 text-primary">
                            {origin}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 font-medium">
                          {fmtCurrency(gross, tx.currency)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-emerald-400">
                          {fmtCurrency(extNet, tx.currency)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-xs text-muted-foreground">
                          {availIso ? new Date(availIso).toLocaleDateString("pt-PT") : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
