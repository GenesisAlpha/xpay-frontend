"use client";

import { Activity, BarChart3, CircleDollarSign, ShieldCheck } from "lucide-react";
import { EmptyState, ErrorState, PageHeader, StatCard } from "@/components/shared";
import { AreaTrend, BarTrend } from "@/components/shared/charts";
import { FinanceCurrencySelector } from "@/components/shared/finance-currency-selector";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAnalyticsOverview } from "@/hooks/queries";
import { useT } from "@/lib/i18n";
import { formatCurrency, formatPercent } from "@/lib/utils";
import { useFinanceCurrencyStore } from "@/stores/finance-currency";

const methodLabels: Record<string, string> = {
  card: "Cartão", pix: "PIX", mbway: "MB WAY", mb_way: "MB WAY",
  multibanco: "Multibanco", apple_pay: "Apple Pay", google_pay: "Google Pay",
};

export default function AnalyticsPage() {
  const t = useT();
  const currency = useFinanceCurrencyStore((state) => state.currency);
  const { data: metrics, isPending, isError, refetch } = useAnalyticsOverview(currency);
  const money = (value: number) => formatCurrency(value, currency);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t("nav.analytics")}
        description={`Pagamentos, taxas registradas e aprovação em ${currency}.`}
        actions={<FinanceCurrencySelector />}
      />
      {isPending ? <Skeleton className="h-52 rounded-xl" /> : isError ? (
        <ErrorState message="Não foi possível carregar os dados dos pagamentos." onRetry={() => refetch()} />
      ) : metrics?.currency !== currency ? (
        <EmptyState title="Dados por moeda indisponíveis" description="A API não retornou os indicadores para esta moeda." />
      ) : !metrics.transactions.total ? (
        <EmptyState icon={Activity} title="Nenhum pagamento nesta moeda" description="Os indicadores são preenchidos conforme as transações são registradas." />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            {metrics.volume != null && <StatCard label="Volume processado" value={metrics.volume} icon={CircleDollarSign} accent="blue" format={money} />}
            {metrics.revenue != null && <StatCard label="Taxas registradas" value={metrics.revenue} icon={BarChart3} accent="violet" format={money} />}
            {metrics.approvalRate != null && <StatCard label="Taxa de aprovação" value={metrics.approvalRate} icon={ShieldCheck} accent="green" format={formatPercent} />}
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="min-w-0 gap-3 p-5">
              <div>
                <h2 className="font-semibold">Volume processado</h2>
                <p className="text-sm text-muted-foreground">Últimos 30 dias</p>
              </div>
              {metrics.volumeSeries?.length ? <AreaTrend data={metrics.volumeSeries} formatter={money} /> : <p className="text-sm text-muted-foreground">Sem histórico para o período.</p>}
            </Card>
            <Card className="min-w-0 gap-3 p-5">
              <div>
                <h2 className="font-semibold">Taxas registradas</h2>
                <p className="text-sm text-muted-foreground">Últimos 30 dias</p>
              </div>
              {metrics.revenueSeries?.length ? <AreaTrend data={metrics.revenueSeries} color="var(--chart-2)" formatter={money} /> : <p className="text-sm text-muted-foreground">Sem histórico para o período.</p>}
            </Card>
          </div>
          {Boolean(metrics.paymentMethods?.length) && (
            <Card className="min-w-0 gap-3 p-5">
              <div>
                <h2 className="font-semibold">Métodos de pagamento</h2>
                <p className="text-sm text-muted-foreground">Distribuição dos pagamentos concluídos em {currency}</p>
              </div>
              <BarTrend
                data={(metrics.paymentMethods ?? []).map((item) => ({ name: methodLabels[item.method] ?? item.method, share: item.share }))}
                dataKey={[{ key: "share", color: "var(--chart-1)", name: "Participação" }]}
                xKey="name"
                formatter={formatPercent}
              />
            </Card>
          )}
        </>
      )}
    </div>
  );
}
