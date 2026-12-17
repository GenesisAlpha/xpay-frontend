"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Calculator, Eye, GitBranch, Layers, RefreshCw, Server, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { requestData } from "@/lib/api/client";

type ProviderAccountRow = {
  id: string;
  alias: string;
  provider: string;
  environment: string;
  status: string;
  geography?: string;
};

type RouteRow = {
  id: string;
  name?: string;
  code?: string;
  status?: string;
  method?: string;
  currency?: string;
};

type FeePolicyRow = {
  id: string;
  method?: string | null;
  currency?: string | null;
  flow?: string;
  percentBps: number;
  fixedMinorAmount: number;
  minFeeMinorAmount?: number | null;
  maxFeeMinorAmount?: number | null;
};

type FeeSimResult = {
  grossAmount?: number;
  feeAmount: number;
  netAmount: number;
  percentBps?: number;
  fixedMinorAmount?: number;
  feePolicyId?: string | null;
};

type ObserverStoreBinding = {
  id: string;
  storeCode: string;
  name: string;
  merchantEmail: string;
  status: string;
  observerConfig?: { observerBindings?: Array<{ id: string; campaignSlug?: string; urlOrigins?: string[]; livemode: boolean; enabled: boolean }> };
};

type UnmatchedCase = {
  id: string;
  caseType: string;
  amount?: string | number | null;
  currency?: string | null;
  status: string;
  createdAt: string;
  eventInbox?: { eventId: string; eventType: string; processingStatus: string } | null;
};

type BillingRailsData = {
  supportedV3Rails: string[];
  excludedNetworks: string[];
  rails: Array<{
    id: string;
    rail: string;
    beneficiaryRef: string;
    isActive: boolean;
    marketplacePayment: Record<string, unknown> | null;
    updatedAt: string;
  }>;
};

export default function AdminControlPlane() {
  const qc = useQueryClient();
  const [simMerchantId, setSimMerchantId] = useState("");
  const [simAmount, setSimAmount] = useState("100");
  const [simCurrency, setSimCurrency] = useState("EUR");
  const [simMethod, setSimMethod] = useState("card");
  const [reconcileMsg, setReconcileMsg] = useState("");

  const providers = useQuery({
    queryKey: ["cp-provider-accounts"],
    queryFn: () => requestData<ProviderAccountRow[]>({ url: "control-plane/provider-accounts" }),
    retry: false,
  });

  const routes = useQuery({
    queryKey: ["cp-routes"],
    queryFn: () => requestData<RouteRow[]>({ url: "control-plane/routes" }),
    retry: false,
  });

  const feePolicies = useQuery({
    queryKey: ["cp-fee-policies"],
    queryFn: () => requestData<FeePolicyRow[]>({ url: "control-plane/fee-policies" }),
    retry: false,
  });

  const billingRails = useQuery({
    queryKey: ["cp-billing-rails"],
    queryFn: () => requestData<BillingRailsData>({ url: "marketplace/admin/rails" }),
    retry: false,
  });

  const observerBindings = useQuery({
    queryKey: ["cp-observer-bindings"],
    queryFn: () => requestData<ObserverStoreBinding[]>({ url: "admin/observer/bindings" }),
    retry: false,
  });

  const unmatchedCases = useQuery({
    queryKey: ["cp-observer-unmatched"],
    queryFn: () => requestData<UnmatchedCase[]>({ url: "admin/observer/unmatched" }),
    retry: false,
  });

  const feeSim = useMutation({
    mutationFn: () =>
      requestData<FeeSimResult>({
        url: "commercial-exec001/admin/fee/calculate",
        method: "GET",
        params: {
          merchantId: simMerchantId.trim(),
          amount: Number(simAmount),
          currency: simCurrency.toUpperCase(),
          method: simMethod,
          flow: "transaction",
        },
      }),
  });

  const runReconcile = useMutation({
    mutationFn: () =>
      requestData<{ scanned: number; recorded: number; alreadyPresent: number; unmatched: number }>({
        url: "admin/observer/reconcile",
        method: "POST",
        data: { lookbackHours: 24 },
      }),
    onSuccess: (res) => {
      setReconcileMsg(
        `Reconciliação concluída: ${res.scanned} verificados, ${res.recorded} registados, ${res.alreadyPresent} já existentes, ${res.unmatched} sem correspondência.`,
      );
      void qc.invalidateQueries({ queryKey: ["cp-observer-unmatched"] });
    },
    onError: () => setReconcileMsg("Não foi possível executar a reconciliação."),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageHeader
          title="XPAY Master Control Plane"
          description="Providers, Routing Studio, Fee Studio com simulador, Billing Rails V3 e Observer Reconciliation."
        />
        <Button
          variant="outline"
          size="sm"
          onClick={() => void qc.invalidateQueries()}
        >
          <RefreshCw className="mr-2 h-4 w-4" />
          Atualizar Tudo
        </Button>
      </div>

      <Tabs defaultValue="providers" className="space-y-4">
        <TabsList className="flex flex-wrap">
          <TabsTrigger value="providers">
            <Server className="mr-1.5 h-4 w-4" /> Providers
          </TabsTrigger>
          <TabsTrigger value="routing">
            <GitBranch className="mr-1.5 h-4 w-4" /> Routing Studio
          </TabsTrigger>
          <TabsTrigger value="fees">
            <Calculator className="mr-1.5 h-4 w-4" /> Fee Studio
          </TabsTrigger>
          <TabsTrigger value="rails">
            <Layers className="mr-1.5 h-4 w-4" /> Billing Rails V3
          </TabsTrigger>
          <TabsTrigger value="observer">
            <Eye className="mr-1.5 h-4 w-4" /> Observer & Reconciliação
          </TabsTrigger>
        </TabsList>

        <TabsContent value="providers" className="space-y-4">
          <Card className="p-4">
            <h2 className="text-sm font-semibold">Contas Provider Configuradas</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Inventário real da base de dados (credenciais sensíveis e chaves Stripe do LuanBusiness nunca expostas).
            </p>
            <div className="mt-4 space-y-2">
              {providers.isLoading ? (
                <p className="text-sm text-muted-foreground">A carregar providers...</p>
              ) : !providers.data?.length ? (
                <p className="text-sm text-muted-foreground">Nenhuma conta provider registada.</p>
              ) : (
                providers.data.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3 text-sm"
                  >
                    <div>
                      <span className="font-semibold">{p.alias}</span>
                      <span className="ml-2 text-xs text-muted-foreground">
                        {p.provider} · {p.environment} {p.geography ? `· ${p.geography}` : ""}
                      </span>
                    </div>
                    <Badge variant={p.status === "active" ? "default" : "secondary"}>{p.status}</Badge>
                  </div>
                ))
              )}
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="routing" className="space-y-4">
          <Card className="p-4">
            <h2 className="text-sm font-semibold">Routing Studio · Rotas Ativas</h2>
            <div className="mt-4 space-y-2">
              {routes.isLoading ? (
                <p className="text-sm text-muted-foreground">A carregar rotas...</p>
              ) : !routes.data?.length ? (
                <p className="text-sm text-muted-foreground">
                  Sem rotas customizadas no Routing Studio (utilizando resolução padrão por Store / Vault).
                </p>
              ) : (
                routes.data.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between rounded-lg border border-border p-3 text-sm"
                  >
                    <span>{r.name ?? r.code ?? r.id}</span>
                    <Badge variant="outline">{r.status ?? "active"}</Badge>
                  </div>
                ))
              )}
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="fees" className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card className="p-4 space-y-3">
              <h2 className="text-sm font-semibold">Simulador de Fees (Net = Gross − XPAY Fees)</h2>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div>
                  <label className="text-xs text-muted-foreground">Merchant ID</label>
                  <Input
                    placeholder="UUID do merchant"
                    value={simMerchantId}
                    onChange={(e) => setSimMerchantId(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground">Montante</label>
                  <Input value={simAmount} onChange={(e) => setSimAmount(e.target.value)} />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground">Moeda</label>
                  <Input value={simCurrency} onChange={(e) => setSimCurrency(e.target.value)} />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground">Método</label>
                  <Input value={simMethod} onChange={(e) => setSimMethod(e.target.value)} />
                </div>
              </div>
              <Button size="sm" onClick={() => feeSim.mutate()} disabled={feeSim.isPending || !simMerchantId.trim()}>
                Simular Fee
              </Button>
              {feeSim.data && (
                <div className="rounded-lg border border-border bg-muted/20 p-3 text-sm space-y-1">
                  <p>
                    <strong>XPAY Fee:</strong> {feeSim.data.feeAmount} {simCurrency.toUpperCase()}
                  </p>
                  <p>
                    <strong>Net Merchant:</strong> {feeSim.data.netAmount} {simCurrency.toUpperCase()}
                  </p>
                </div>
              )}
            </Card>

            <Card className="p-4">
              <h2 className="text-sm font-semibold">Políticas de Fee Versionadas</h2>
              <div className="mt-3 space-y-2">
                {!feePolicies.data?.length ? (
                  <p className="text-sm text-muted-foreground">Nenhuma política customizada configurada.</p>
                ) : (
                  feePolicies.data.map((fp) => (
                    <div key={fp.id} className="rounded border border-border p-2.5 text-xs">
                      <span className="font-semibold">
                        {(fp.percentBps / 100).toFixed(2)}% + {(fp.fixedMinorAmount / 100).toFixed(2)}
                      </span>{" "}
                      · {fp.currency ?? "ALL"} · {fp.method ?? "ALL"} · {fp.flow ?? "transaction"}
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="rails" className="space-y-4">
          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold">Billing Manual V3 · Meios de Recebimento</h2>
                <p className="text-xs text-muted-foreground">
                  Rails permitidos: EUR IBAN, GBP IBAN, PIX BRL, USDT (ERC20, TRC20, Solana) e BTC. Polygon excluído.
                </p>
              </div>
              <Badge variant="outline">
                <ShieldCheck className="mr-1 h-3.5 w-3.5" /> Confirmação 100% Manual
              </Badge>
            </div>
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              {(billingRails.data?.supportedV3Rails ?? []).map((code) => {
                const row = billingRails.data?.rails.find((r) => r.rail === code);
                return (
                  <div
                    key={code}
                    className="flex items-center justify-between rounded-lg border border-border p-3 text-sm"
                  >
                    <div>
                      <p className="font-mono font-semibold">{code}</p>
                      <p className="text-xs text-muted-foreground">
                        {row ? row.beneficiaryRef : "Não configurado / pendente de verificação"}
                      </p>
                    </div>
                    <Badge variant={row?.isActive ? "default" : "secondary"}>
                      {row?.isActive ? "ATIVO" : "DESATIVADO"}
                    </Badge>
                  </div>
                );
              })}
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="observer" className="space-y-4">
          <Card className="p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold">Associações Observer & Reconciliação Stripe</h2>
                <p className="text-xs text-muted-foreground">
                  Eventos sem associação ficam registados para reconciliação (nunca atribuídos cegamente).
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => runReconcile.mutate()}
                disabled={runReconcile.isPending}
              >
                Executar Reconciliação (24h)
              </Button>
            </div>
            {reconcileMsg && <p className="text-xs text-primary">{reconcileMsg}</p>}
            <div className="space-y-2">
              {(observerBindings.data ?? []).map((s) => (
                <div key={s.id} className="rounded-lg border border-border p-3 text-sm">
                  <div className="flex items-center justify-between">
                    <strong>
                      {s.name} ({s.storeCode})
                    </strong>
                    <span className="text-xs text-muted-foreground">{s.merchantEmail}</span>
                  </div>
                  <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                    {(s.observerConfig?.observerBindings ?? []).map((b) => (
                      <div key={b.id}>
                        <Badge variant={b.enabled ? "default" : "secondary"} className="mr-2">
                          {b.id}
                        </Badge>
                        {b.campaignSlug ? `campanha=${b.campaignSlug} · ` : ""}
                        {(b.urlOrigins ?? []).join(", ")} ({b.livemode ? "LIVE" : "TEST"})
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="pt-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Casos de Reconciliação Abertos ({unmatchedCases.data?.length ?? 0})
              </h3>
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
