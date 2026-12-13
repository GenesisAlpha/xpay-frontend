"use client";

import { useQuery } from "@tanstack/react-query";
import { Banknote, RefreshCw } from "lucide-react";
import { EmptyState, ErrorState, PageHeader } from "@/components/shared";
import { BarTrend } from "@/components/shared/charts";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requestData } from "@/lib/api/client";
import { formatCurrency, formatNumber } from "@/lib/utils";

type RevenueMetric = { currency: string; count: number; volume: number; fees: number };

export default function AdminRevenuePage() {
  const query = useQuery({
    queryKey: ["admin", "revenue", "by-currency"],
    queryFn: () => requestData<{ metrics: RevenueMetric[] }>({ url: "admin/revenue", method: "GET" }),
  });

  const metrics = query.data?.metrics ?? [];

  return (
    <div className="space-y-6">
      <PageHeader title="Volume e taxas" description="Pagamentos concluídos agrupados pela moeda da transação." actions={
        <Button variant="outline" onClick={() => query.refetch()} disabled={query.isFetching}><RefreshCw /> Atualizar</Button>
      } />
      {query.isPending ? <Skeleton className="h-36 rounded-xl" /> : query.isError ? (
        <ErrorState message="Não foi possível carregar os dados de volume e taxas." onRetry={() => query.refetch()} />
      ) : !metrics.length ? (
        <EmptyState icon={Banknote} title="Nenhum pagamento concluído" />
      ) : (
        <>
          <Card className="gap-3 p-5">
            <h2 className="font-semibold">Quantidade de pagamentos por moeda</h2>
            <BarTrend data={metrics} dataKey={[{ key: "count", color: "var(--chart-1)", name: "Pagamentos" }]} xKey="currency" formatter={formatNumber} />
          </Card>
          <Card className="gap-0 py-0">
            <Table scrollLabel="Volume e taxas por moeda">
              <TableHeader>
                <TableRow><TableHead>Moeda</TableHead><TableHead className="text-right">Pagamentos</TableHead><TableHead className="text-right">Volume</TableHead><TableHead className="text-right">Taxas registradas</TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {metrics.map((metric) => (
                  <TableRow key={metric.currency}>
                    <TableCell className="font-medium">{metric.currency}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatNumber(metric.count)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatCurrency(metric.volume, metric.currency)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatCurrency(metric.fees, metric.currency)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </>
      )}
    </div>
  );
}
