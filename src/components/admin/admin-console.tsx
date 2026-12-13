"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ShieldCheck,
  Building2,
  Activity,
  Wallet,
  Server,
  Search,
  RefreshCw,
  TrendingUp,
  Receipt,
  AlertTriangle,
  Lock,
  ArrowLeft,
  MoreHorizontal,
  Snowflake,
  Ban,
  Play,
  Database,
  Globe2,
} from "lucide-react";
import { useAuth } from "@/stores/auth";
import { useUi } from "@/stores/ui";
import { xpApi } from "@/lib/api/xpApi";
import { API_DOMAIN } from "@/config/api";
import { XPayLogo } from "@/components/brand/XPayLogo";
import { useAdminHealthSnapshot } from "@/components/admin/admin-health";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import { cn, formatCurrency, formatNumber } from "@/lib/utils";
import type { AdminMerchant } from "@/types";

interface AdminTxRow {
  id: string;
  reference?: string;
  merchantName?: string;
  merchantEmail?: string;
  merchant?: { name?: string; email?: string };
  amount: number;
  currency?: string;
  status: string;
  gateway?: string;
  method?: string;
  createdAt?: string;
}

interface AdminWalletRow {
  id: string;
  merchantName?: string;
  merchant?: { name?: string; email?: string };
  currency?: string;
  label?: string;
  available?: number;
  availableBalance?: number;
  pendingSettlementAmount?: number;
  pendingSettlementCount?: number;
  pendingBalance?: number;
  reserved?: number;
  reservedBalance?: number;
  balance?: number;
  status?: string;
}

interface AdminGatewayRow {
  id?: string;
  name?: string;
  provider?: string;
  gateway?: string;
  mode?: string;
  keyMode?: string;
  enabled?: boolean;
  isActive?: boolean;
  hasCredentials?: boolean;
  hasPublicKey?: boolean;
  hasWebhookSecret?: boolean;
  status?: string;
  keyPreview?: string;
  maskedKey?: string;
  publicKeyPreview?: string;
  merchant?: { name?: string; email?: string };
  store?: { name?: string; storeCode?: string };
  updatedAt?: string;
}

function asArray<T>(input: unknown, keys: string[]): T[] {
  if (Array.isArray(input)) return input as T[];
  if (input && typeof input === "object") {
    const obj = input as Record<string, unknown>;
    for (const k of keys) {
      if (Array.isArray(obj[k])) return obj[k] as T[];
    }
  }
  return [];
}

function metricCount(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? formatNumber(value) : "—";
}

function StatusPill({ status }: { status?: string }) {
  const s = (status || "unknown").toLowerCase();
  const tone =
    s === "active" || s === "online" || s === "succeeded" || s === "approved" || s === "paid" || s === "up" || s === "operational"
      ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
      : s === "pending" || s === "processing" || s === "frozen" || s === "degraded"
        ? "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400"
        : "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-400";

  return (
    <Badge variant="outline" className={cn("capitalize font-medium text-[11px]", tone)}>
      {status || "unknown"}
    </Badge>
  );
}

export function AdminConsole({ standalone = false }: { standalone?: boolean }) {
  const router = useRouter();
  const user = useAuth((s) => s.user);
  const authenticated = useAuth((s) => s.authenticated);
  const setAppView = useUi((s) => s.setAppView);
  const qc = useQueryClient();

  const [tab, setTab] = React.useState("overview");
  const [merchantSearch, setMerchantSearch] = React.useState("");
  const [txSearch, setTxSearch] = React.useState("");
  const [txStatus, setTxStatus] = React.useState("all");

  const isAdmin =
    authenticated &&
    !!user &&
    user.role?.toLowerCase() === "admin";

  const overviewQuery = useQuery({
    queryKey: ["admin", "console", "overview"],
    queryFn: () => xpApi.admin.overview(),
    enabled: isAdmin,
  });

  const merchantsQuery = useQuery({
    queryKey: ["admin", "console", "merchants"],
    queryFn: () => xpApi.admin.merchants(),
    enabled: isAdmin,
  });

  const transactionsQuery = useQuery({
    queryKey: ["admin", "console", "transactions", txStatus, txSearch],
    queryFn: () =>
      xpApi.admin.transactions({
        limit: 50,
        ...(txStatus !== "all" ? { status: txStatus } : {}),
        ...(txSearch.trim() ? { search: txSearch.trim() } : {}),
      }),
    enabled: isAdmin,
  });

  const walletsQuery = useQuery({
    queryKey: ["admin", "console", "wallets"],
    queryFn: () => xpApi.admin.wallets(),
    enabled: isAdmin,
  });

  const gatewaysQuery = useQuery({
    queryKey: ["admin", "console", "gateways"],
    queryFn: () => xpApi.admin.gateways(),
    enabled: isAdmin,
  });

  const liveHealthQuery = useAdminHealthSnapshot(isAdmin);

  const merchantStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: AdminMerchant["status"] }) =>
      xpApi.admin.setMerchantStatus(id, status),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["admin"] });
      toast.success(`Merchant atualizado para "${vars.status}"`);
    },
    onError: () => toast.error("Não foi possível atualizar o status do merchant"),
  });

  const refreshAll = () => {
    qc.invalidateQueries({ queryKey: ["admin", "console"] });
    void liveHealthQuery.refetch();
  };

  // Role Guard
  if (!isAdmin) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center p-6">
        <Card className="w-full max-w-md border-border bg-card p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <Lock className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            Acesso Administrativo Restrito
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Esta área requer permissão de administrador (<code className="font-mono text-xs">ADMIN</code>).
            {!authenticated
              ? " Faça login com uma conta administrativa XPay Expert para continuar."
              : ` Sua conta atual (${user?.email}) possui perfil de merchant.`}
          </p>
          <div className="mt-6 flex justify-center gap-2">
            <Button
              variant="outline"
              onClick={() => {
                if (standalone) {
                  router.push("/");
                } else {
                  setAppView(authenticated ? "merchant" : "login");
                }
              }}
              className="gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              {authenticated ? "Voltar ao Dashboard" : "Ir para Login"}
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const overview = (overviewQuery.data ?? {}) as Record<string, unknown>;
  const txCounts = (overview.transactionCounts ?? {}) as Record<string, unknown>;
  const pendingSettlements = (overview.pendingSettlements ?? {}) as Record<string, unknown>;
  const merchants = merchantsQuery.data ?? [];
  const transactions = asArray<AdminTxRow>(transactionsQuery.data, [
    "items",
    "transactions",
    "rows",
    "data",
  ]);
  const wallets = asArray<AdminWalletRow>(walletsQuery.data, [
    "wallets",
    "items",
    "rows",
    "data",
  ]);
  const gateways = asArray<AdminGatewayRow>(gatewaysQuery.data, [
    "items",
    "gateways",
    "providers",
    "data",
  ]);

  const filteredMerchants = merchants.filter((m) => {
    if (!merchantSearch.trim()) return true;
    const q = merchantSearch.toLowerCase();
    return (
      (m.name || "").toLowerCase().includes(q) ||
      (m.email || "").toLowerCase().includes(q) ||
      (m.id || "").toLowerCase().includes(q)
    );
  });

  const health = liveHealthQuery.data;
  const isOnline = health?.status === "ONLINE";

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          {standalone && <XPayLogo variant="icon" size="md" />}
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Command Center
              </h1>
              <Badge
                variant="outline"
                className="border-(--xpay-gold)/30 bg-(--xpay-gold)/10 text-[11px] font-semibold text-(--chart-2)"
              >
                <ShieldCheck className="mr-1 h-3 w-3" />
                ADMIN
              </Badge>
            </div>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Gestão global de merchants, transações, liquidações, gateways e saúde da infraestrutura.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {standalone && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                router.push("/");
              }}
              className="gap-1.5"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Portal Principal
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={refreshAll} className="gap-1.5">
            <RefreshCw className="h-3.5 w-3.5" />
            Atualizar
          </Button>
        </div>
      </div>

      {/* Infrastructure snapshot */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-xs">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className={cn("size-2.5 rounded-full", isOnline ? "bg-primary" : "bg-muted-foreground")} />
          <div className="text-xs">
            <span className="font-semibold text-foreground">
              API Core ({API_DOMAIN}):{" "}
            </span>
            <span className={isOnline ? "font-medium text-emerald-600 dark:text-lime-400" : "text-amber-600"}>
              {liveHealthQuery.isLoading ? "Verificando…" : health?.status || "Sem leitura"}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          {health?.database?.status && (
            <Badge variant="secondary" className="gap-1 font-normal">
              <Database className="h-3 w-3 text-emerald-600 dark:text-lime-400" />
              DB: {health.database.status}
            </Badge>
          )}
          {typeof health?.database?.latencyMs === "number" && (
            <Badge variant="secondary" className="font-mono text-[11px] font-normal">
              {health.database.latencyMs} ms
            </Badge>
          )}
        </div>
      </div>

      {/* Platform KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Pagamentos concluídos",
            value: metricCount(txCounts.succeeded),
            sub: "Transações com status concluído",
            icon: Receipt,
          },
          {
            label: "Liquidações pendentes",
            value: metricCount(pendingSettlements.count),
            sub: "Movimentos aguardando liberação",
            icon: TrendingUp,
          },
          {
            label: "Merchants Ativos",
            value: metricCount(overview.activeMerchants),
            sub: "Contas ativas na plataforma",
            icon: Building2,
          },
          {
            label: "Transações Globais",
            value: metricCount(txCounts.total),
            sub: "Todos os gateways",
            icon: Receipt,
          },
        ].map((kpi) => (
          <Card key={kpi.label} className="border-border bg-card p-5 shadow-xs">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground">{kpi.label}</p>
                {overviewQuery.isLoading ? (
                  <Skeleton className="mt-2 h-7 w-28" />
                ) : (
                  <p className="mt-1.5 text-2xl font-bold tracking-tight text-foreground">
                    {kpi.value}
                  </p>
                )}
                <p className="mt-1 text-[11px] text-muted-foreground">{kpi.sub}</p>
              </div>
              <div className="grid size-9 place-items-center rounded-lg bg-primary/10 text-primary">
                <kpi.icon className="h-4 w-4" />
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Main Admin Tabs */}
      <Tabs value={tab} onValueChange={setTab} className="space-y-4">
        <TabsList className="h-auto flex-wrap justify-start gap-1 bg-muted/70 p-1">
          <TabsTrigger value="overview" className="gap-1.5 text-xs">
            <Activity className="h-3.5 w-3.5" /> Overview
          </TabsTrigger>
          <TabsTrigger value="merchants" className="gap-1.5 text-xs">
            <Building2 className="h-3.5 w-3.5" /> Merchants ({merchants.length})
          </TabsTrigger>
          <TabsTrigger value="transactions" className="gap-1.5 text-xs">
            <Receipt className="h-3.5 w-3.5" /> Global Transactions
          </TabsTrigger>
          <TabsTrigger value="wallets" className="gap-1.5 text-xs">
            <Wallet className="h-3.5 w-3.5" /> Wallets & Settlements
          </TabsTrigger>
          <TabsTrigger value="gateways" className="gap-1.5 text-xs">
            <Server className="h-3.5 w-3.5" /> Gateways & Health
          </TabsTrigger>
        </TabsList>

        {/* OVERVIEW TAB */}
        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card className="border-border bg-card p-5 shadow-xs">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-foreground">Merchants Recentes</h3>
                <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setTab("merchants")}>
                  Ver todos
                </Button>
              </div>
              {merchantsQuery.isLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : merchants.length === 0 ? (
                <p className="py-8 text-center text-xs text-muted-foreground">
                  Nenhum merchant retornado pela API ainda.
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {merchants.slice(0, 5).map((m) => (
                    <div key={m.id} className="flex items-center justify-between py-2.5 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">{m.name}</p>
                        <p className="truncate text-xs text-muted-foreground">{m.email}</p>
                      </div>
                      <StatusPill status={m.status || "active"} />
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="border-border bg-card p-5 shadow-xs">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-foreground">Últimas Transações</h3>
                <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setTab("transactions")}>
                  Monitor global
                </Button>
              </div>
              {transactionsQuery.isLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : transactions.length === 0 ? (
                <p className="py-8 text-center text-xs text-muted-foreground">
                  Nenhuma transação global registrada ainda.
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {transactions.slice(0, 5).map((tx) => (
                    <div key={tx.id} className="flex items-center justify-between py-2.5 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-mono text-xs font-medium text-foreground">
                          {tx.reference || tx.id}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {tx.merchantName || tx.merchant?.name || tx.gateway || "Platform"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-semibold text-foreground">
                          {formatCurrency(Number(tx.amount) || 0, tx.currency || "EUR")}
                        </span>
                        <StatusPill status={tx.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </TabsContent>

        {/* MERCHANTS TAB */}
        <TabsContent value="merchants" className="space-y-4">
          <Card className="border-border bg-card p-5 shadow-xs">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1 sm:max-w-sm">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={merchantSearch}
                  onChange={(e) => setMerchantSearch(e.target.value)}
                  placeholder="Buscar por nome, e-mail ou ID..."
                  className="pl-9 text-sm"
                />
              </div>
              <span className="text-xs text-muted-foreground">
                {filteredMerchants.length} merchant(s)
              </span>
            </div>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Merchant</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Volume</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {merchantsQuery.isLoading ? (
                    <TableRow>
                      <TableCell colSpan={4}>
                        <Skeleton className="h-10 w-full" />
                      </TableCell>
                    </TableRow>
                  ) : filteredMerchants.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="py-10 text-center text-sm text-muted-foreground">
                        Nenhum merchant encontrado.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredMerchants.map((m) => (
                      <TableRow key={m.id}>
                        <TableCell>
                          <div className="font-medium text-foreground">{m.name}</div>
                          <div className="text-xs text-muted-foreground">{m.email}</div>
                        </TableCell>
                        <TableCell>
                          <StatusPill status={m.status || "active"} />
                        </TableCell>
                        <TableCell className="font-medium">
                          {formatCurrency(Number(m.volume ?? 0), "EUR")}
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuLabel className="text-xs">Alterar Status</DropdownMenuLabel>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() =>
                                  merchantStatusMutation.mutate({ id: m.id, status: "active" })
                                }
                              >
                                <Play className="mr-2 h-3.5 w-3.5 text-emerald-600" /> Ativar
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() =>
                                  merchantStatusMutation.mutate({ id: m.id, status: "frozen" })
                                }
                              >
                                <Snowflake className="mr-2 h-3.5 w-3.5 text-amber-600" /> Congelar
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="text-rose-600 focus:text-rose-600"
                                onClick={() =>
                                  merchantStatusMutation.mutate({ id: m.id, status: "suspended" })
                                }
                              >
                                <Ban className="mr-2 h-3.5 w-3.5" /> Suspender
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </Card>
        </TabsContent>

        {/* GLOBAL TRANSACTIONS TAB */}
        <TabsContent value="transactions" className="space-y-4">
          <Card className="border-border bg-card p-5 shadow-xs">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1 sm:max-w-sm">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={txSearch}
                  onChange={(e) => setTxSearch(e.target.value)}
                  placeholder="Filtrar referência, ID ou merchant..."
                  className="pl-9 text-sm"
                />
              </div>
              <Select value={txStatus} onValueChange={setTxStatus}>
                <SelectTrigger className="w-full sm:w-44">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os status</SelectItem>
                  <SelectItem value="succeeded">Succeeded</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="processing">Processing</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                  <SelectItem value="canceled">Canceled</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID / Referência</TableHead>
                    <TableHead>Merchant</TableHead>
                    <TableHead>Gateway</TableHead>
                    <TableHead>Valor</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactionsQuery.isLoading ? (
                    <TableRow>
                      <TableCell colSpan={5}>
                        <Skeleton className="h-10 w-full" />
                      </TableCell>
                    </TableRow>
                  ) : transactions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="py-10 text-center text-sm text-muted-foreground">
                        Nenhuma transação encontrada para os filtros atuais.
                      </TableCell>
                    </TableRow>
                  ) : (
                    transactions.map((tx) => (
                      <TableRow key={tx.id}>
                        <TableCell className="font-mono text-xs">
                          {tx.reference || tx.id}
                        </TableCell>
                        <TableCell className="text-sm">
                          {tx.merchantName || tx.merchant?.name || "—"}
                        </TableCell>
                        <TableCell className="text-xs uppercase text-muted-foreground">
                          {tx.gateway || tx.method || "—"}
                        </TableCell>
                        <TableCell className="font-semibold">
                          {formatCurrency(Number(tx.amount) || 0, tx.currency || "EUR")}
                        </TableCell>
                        <TableCell>
                          <StatusPill status={tx.status} />
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </Card>
        </TabsContent>

        {/* WALLETS & SETTLEMENTS TAB */}
        <TabsContent value="wallets" className="space-y-4">
          <Card className="border-border bg-card p-5 shadow-xs">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  Wallets & Liquidações Globais
                </h3>
                <p className="text-xs text-muted-foreground">
                  Saldos disponíveis, pendentes e reservas de todos os merchants.
                </p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Merchant</TableHead>
                    <TableHead>Moeda</TableHead>
                    <TableHead>Disponível</TableHead>
                    <TableHead>Pendente</TableHead>
                    <TableHead>Reserva</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {walletsQuery.isLoading ? (
                    <TableRow>
                      <TableCell colSpan={5}>
                        <Skeleton className="h-10 w-full" />
                      </TableCell>
                    </TableRow>
                  ) : wallets.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="py-10 text-center text-sm text-muted-foreground">
                        Nenhuma wallet global retornada pela API.
                      </TableCell>
                    </TableRow>
                  ) : (
                    wallets.map((w) => (
                      <TableRow key={w.id}>
                        <TableCell className="font-medium">
                          {w.merchantName || w.merchant?.name || w.label || w.id}
                        </TableCell>
                        <TableCell className="font-mono text-xs">{w.currency || "EUR"}</TableCell>
                        <TableCell className="font-semibold text-emerald-700 dark:text-emerald-400">
                          {formatCurrency(
                            Number(w.available ?? w.availableBalance ?? w.balance ?? 0),
                            w.currency || "EUR"
                          )}
                        </TableCell>
                        <TableCell>
                          {formatCurrency(
                            Number(w.pendingSettlementAmount ?? w.pendingBalance ?? 0),
                            w.currency || "EUR"
                          )}
                        </TableCell>
                        <TableCell>
                          {formatCurrency(
                            Number(w.reserved ?? w.reservedBalance ?? 0),
                            w.currency || "EUR"
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </Card>
        </TabsContent>

        {/* GATEWAYS & HEALTH TAB */}
        <TabsContent value="gateways" className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Live Health Card */}
            <Card className="border-border bg-card p-5 shadow-xs">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Globe2 className="h-4 w-4 text-emerald-600 dark:text-lime-400" />
                  <h3 className="text-sm font-semibold text-foreground">
                    Saúde da API
                  </h3>
                </div>
                <StatusPill status={health?.status} />
              </div>
              <dl className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg border border-border bg-muted/40 p-3">
                  <dt className="text-muted-foreground">Endpoint</dt>
                  <dd className="mt-1 truncate font-mono font-medium text-foreground">
                    {API_DOMAIN}/api/v1/admin/health
                  </dd>
                </div>
                <div className="rounded-lg border border-border bg-muted/40 p-3">
                  <dt className="text-muted-foreground">Database</dt>
                  <dd className="mt-1 font-semibold text-foreground">
                    {health?.database?.status || "—"}
                  </dd>
                </div>
                <div className="rounded-lg border border-border bg-muted/40 p-3">
                  <dt className="text-muted-foreground">Latência</dt>
                  <dd className="mt-1 font-mono font-semibold text-foreground">
                    {typeof health?.database?.latencyMs === "number" ? `${health.database.latencyMs} ms` : "—"}
                  </dd>
                </div>
                <div className="rounded-lg border border-border bg-muted/40 p-3">
                  <dt className="text-muted-foreground">Consulta</dt>
                  <dd className="mt-1 font-mono font-medium text-foreground">
                    {health?.timestamp ? new Date(health.timestamp).toLocaleTimeString() : "—"}
                  </dd>
                </div>
              </dl>
            </Card>

            {/* Gateways (Redacted) Card */}
            <Card className="border-border bg-card p-5 shadow-xs">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Server className="h-4 w-4 text-emerald-600 dark:text-lime-400" />
                  <h3 className="text-sm font-semibold text-foreground">
                    Gateways Configurados (Credenciais Mascaradas)
                  </h3>
                </div>
              </div>
              {gatewaysQuery.isLoading ? (
                <Skeleton className="h-24 w-full" />
              ) : gateways.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border p-4 text-xs text-muted-foreground">
                  {gatewaysQuery.isError ? "Não foi possível carregar os gateways." : "Nenhuma configuração de gateway encontrada."}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {gateways.map((gw, idx) => (
                    <div
                      key={gw.id || gw.name || idx}
                      className="flex items-center justify-between rounded-xl border border-border bg-muted/30 px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold uppercase text-foreground">
                          {gw.name || gw.provider || gw.gateway || "Gateway"}
                          {gw.store?.storeCode ? ` · ${gw.store.storeCode}` : ""}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                          {gw.maskedKey ||
                            gw.keyPreview ||
                            gw.publicKeyPreview ||
                            (gw.hasCredentials ? "•••••••• (configured · redacted)" : "unconfigured")}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {(gw.keyMode || gw.mode) && (
                          <Badge variant="secondary" className="text-[10px] uppercase">
                            {gw.keyMode || gw.mode}
                          </Badge>
                        )}
                        <StatusPill status={gw.status || (gw.isActive || gw.enabled ? "active" : "inactive")} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-3 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                Todas as chaves secretas são exibidas apenas de forma mascarada (redacted).
              </div>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default AdminConsole;
