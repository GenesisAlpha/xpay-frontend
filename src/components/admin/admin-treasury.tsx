"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw, Wallet } from "lucide-react";
import { EmptyState, ErrorState, PageHeader } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requestData } from "@/lib/api/client";
import { formatCurrency } from "@/lib/utils";

type TreasuryWallet = {
  id: string;
  currency: string;
  label?: string;
  balance: number;
  available: number;
  reserved: number;
  pendingSettlementAmount: number;
  merchant?: { name: string };
};

export default function AdminTreasuryPage() {
  const [currency, setCurrency] = useState("all");
  const query = useQuery({
    queryKey: ["admin", "treasury", "wallets"],
    queryFn: () => requestData<{ wallets: TreasuryWallet[] }>({ url: "admin/treasury/overview", method: "GET" }),
  });
  const wallets = query.data?.wallets ?? [];
  const currencies = [...new Set(wallets.map((wallet) => wallet.currency))].sort();
  const visible = wallets.filter((wallet) => currency === "all" || wallet.currency === currency);

  return (
    <div className="space-y-6">
      <PageHeader title="Tesouraria" description="Saldos contabilísticos, disponíveis, reservados e a liquidar por carteira." actions={
        <Button variant="outline" onClick={() => query.refetch()} disabled={query.isFetching}><RefreshCw /> Atualizar</Button>
      } />
      {query.isPending ? <Skeleton className="h-36 rounded-xl" /> : query.isError ? (
        <ErrorState message="Não foi possível carregar a tesouraria." onRetry={() => query.refetch()} />
      ) : !wallets.length ? (
        <EmptyState icon={Wallet} title="Nenhuma carteira encontrada" />
      ) : (
        <Card className="gap-0 py-0">
          <div className="flex items-center gap-3 border-b px-4 py-3">
            <Label htmlFor="treasury-currency">Moeda</Label>
            <select id="treasury-currency" className="h-9 rounded-md border bg-background px-2 text-sm" value={currency} onChange={(event) => setCurrency(event.target.value)}>
              <option value="all">Todas</option>
              {currencies.map((code) => <option key={code} value={code}>{code}</option>)}
            </select>
          </div>
          <Table scrollLabel="Saldos da tesouraria por moeda">
            <TableHeader>
              <TableRow>
                <TableHead>Carteira</TableHead><TableHead>Moeda</TableHead>
                <TableHead className="text-right">Saldo</TableHead><TableHead className="text-right">Disponível</TableHead>
                <TableHead className="text-right">Reservado</TableHead><TableHead className="text-right">A liquidar</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((wallet) => (
                <TableRow key={wallet.id}>
                  <TableCell className="font-medium">{wallet.merchant?.name || wallet.label || "—"}</TableCell>
                  <TableCell>{wallet.currency}</TableCell>
                  {[wallet.balance, wallet.available, wallet.reserved, wallet.pendingSettlementAmount].map((amount, index) => (
                    <TableCell key={index} className="text-right tabular-nums">{formatCurrency(amount, wallet.currency)}</TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
