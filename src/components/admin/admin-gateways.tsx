"use client";

import { useQuery } from "@tanstack/react-query";
import { RefreshCw, Server } from "lucide-react";
import { EmptyState, ErrorState, PageHeader } from "@/components/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requestData } from "@/lib/api/client";

type GatewayConfiguration = {
  id: string;
  provider: string;
  isActive: boolean;
  keyMode?: string;
  merchant: { name: string } | null;
  store: { name: string } | null;
};

export default function AdminGatewaysPage() {
  const gateways = useQuery({
    queryKey: ["admin", "gateways", "configuration"],
    queryFn: () => requestData<{ items: GatewayConfiguration[] }>({ url: "admin/gateways", method: "GET" }),
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Gateways" description="Configurações de gateway por merchant e Store." actions={
        <Button variant="outline" onClick={() => gateways.refetch()} disabled={gateways.isFetching}><RefreshCw /> Atualizar</Button>
      } />
      {gateways.isPending ? <Skeleton className="h-36 rounded-xl" /> : gateways.isError ? (
        <ErrorState message="Não foi possível carregar as configurações." onRetry={() => gateways.refetch()} />
      ) : !gateways.data.items.length ? (
        <EmptyState icon={Server} title="Nenhuma configuração de gateway" />
      ) : (
        <Card className="gap-0 py-0">
          <Table>
            <TableHeader>
              <TableRow><TableHead>Provedor</TableHead><TableHead>Merchant</TableHead><TableHead>Store</TableHead><TableHead>Ambiente da chave</TableHead><TableHead>Configuração</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {gateways.data.items.map((gateway) => (
                <TableRow key={gateway.id}>
                  <TableCell className="font-semibold">{gateway.provider}</TableCell>
                  <TableCell>{gateway.merchant?.name ?? "—"}</TableCell>
                  <TableCell>{gateway.store?.name ?? "—"}</TableCell>
                  <TableCell>{gateway.keyMode === "test" ? "Teste" : gateway.keyMode === "live" ? "Produção" : "—"}</TableCell>
                  <TableCell><Badge variant={gateway.isActive ? "outline" : "secondary"}>{gateway.isActive ? "Ativa" : "Inativa"}</Badge></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
