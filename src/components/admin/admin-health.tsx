"use client";

import { useQuery } from "@tanstack/react-query";
import { Database, HeartPulse, RefreshCw, Timer } from "lucide-react";
import { ErrorState, PageHeader } from "@/components/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { requestData } from "@/lib/api/client";

export type AdminHealthSnapshot = {
  status: "ONLINE" | "DEGRADED";
  database: { status: "up" | "down"; latencyMs: number };
  uptimeSeconds: number;
  timestamp: string;
};

export function useAdminHealthSnapshot(enabled = true) {
  return useQuery({
    queryKey: ["admin", "health", "snapshot"],
    queryFn: () => requestData<AdminHealthSnapshot>({
      url: "admin/health",
      method: "GET",
      validateStatus: (status) => status === 200 || status === 503,
    }),
    enabled,
  });
}

export default function AdminHealthPage() {
  const health = useAdminHealthSnapshot();
  const snapshot = health.data;
  return (
    <div className="space-y-6">
      <PageHeader title="Saúde do sistema" description="Última verificação da API e da conexão ao banco de dados." actions={
        <Button variant="outline" onClick={() => health.refetch()} disabled={health.isFetching}><RefreshCw /> Atualizar</Button>
      } />
      {health.isPending ? <Skeleton className="h-36 rounded-xl" /> : health.isError ? (
        <ErrorState message="Não foi possível obter a saúde da API." onRetry={() => health.refetch()} />
      ) : snapshot?.database && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <HealthCard title="API" value={snapshot.status === "ONLINE" ? "Operacional" : "Degradada"} icon={HeartPulse} warning={snapshot.status !== "ONLINE"} />
            <HealthCard title="Banco de dados" value={snapshot.database.status === "up" ? `Disponível · ${snapshot.database.latencyMs} ms` : "Indisponível"} icon={Database} warning={snapshot.database.status !== "up"} />
            <HealthCard title="Tempo do processo" value={formatDuration(snapshot.uptimeSeconds)} icon={Timer} />
          </div>
          <p className="text-sm text-muted-foreground">
            Verificado em <time dateTime={snapshot.timestamp}>{new Date(snapshot.timestamp).toLocaleString("pt-BR")}</time>
          </p>
        </>
      )}
    </div>
  );
}

function formatDuration(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return hours > 0 ? `${hours} h ${minutes} min` : `${minutes} min ${seconds % 60} s`;
}

function HealthCard({ title, value, icon: Icon, warning = false }: { title: string; value: string; icon: typeof Timer; warning?: boolean }) {
  return (
    <Card className="gap-3 p-5">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Icon className="size-4 text-(--chart-2)" aria-hidden="true" /> {title}
      </div>
      <Badge variant={warning ? "destructive" : "outline"} className="w-fit">{value}</Badge>
    </Card>
  );
}
