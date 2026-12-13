"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Download, Layers3 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared";
import {
  billingNames, commercialError, CommercialPager, CommercialQueryState, commercialSelectClass, featureNames,
} from "@/components/shared/commercial-ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { commercialApi, commercialPageSize } from "@/lib/api/commercial";
import { storeControlApi } from "@/lib/api/vnext";
import { useAuth } from "@/stores/auth";

export default function CommercialAccessPage() {
  const userId = useAuth(state => state.user?.id);
  const [scope, setScope] = useState({ userId, storeId: "" });
  const storeId = scope.userId === userId ? scope.storeId : "";
  const [plansOffset, setPlansOffset] = useState(0);
  const plans = useQuery({
    queryKey: ["commercial", "plans", userId, plansOffset],
    queryFn: () => commercialApi.listPlans(plansOffset),
    enabled: Boolean(userId),
  });
  const stores = useQuery({
    queryKey: ["commercial", "stores", userId],
    queryFn: () => storeControlApi.list(),
    enabled: Boolean(userId),
  });
  const access = useQuery({
    queryKey: ["commercial", "entitlements", userId, storeId],
    queryFn: () => commercialApi.entitlements(storeId || undefined),
    enabled: Boolean(userId),
    staleTime: 0,
    refetchOnWindowFocus: true,
  });
  const catalog = useMutation({
    mutationFn: async (owner: string) => {
      const products: Awaited<ReturnType<typeof commercialApi.catalogExport>> = [];
      for (let offset = 0; ; offset += commercialPageSize) {
        if (useAuth.getState().user?.id !== owner) throw new Error("A sessão foi alterada.");
        const page = await commercialApi.catalogExport(offset);
        products.push(...page);
        if (page.length < commercialPageSize) break;
      }
      if (useAuth.getState().user?.id !== owner) throw new Error("A sessão foi alterada.");
      const url = URL.createObjectURL(new Blob([JSON.stringify(products, null, 2)], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "xpay-catalogo.json";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
    },
    onError: error => toast.error(commercialError(error, "Não foi possível exportar o catálogo.")),
  });
  const mayExport = !storeId && !access.isError && access.data?.featureCodes.includes("commerce.catalog-export");

  return (
    <div className="space-y-6">
      <PageHeader title="Acesso comercial" description="Consulte os recursos incluídos na sua conta e em cada Store." />
      <Card>
        <CardHeader className="gap-4 sm:flex sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <CardTitle className="flex items-center gap-2"><Layers3 aria-hidden="true" className="size-4 text-primary" /> Recursos ativos</CardTitle>
            <CardDescription>O acesso comercial é independente da aprovação para processar pagamentos.</CardDescription>
          </div>
          <div className="grid gap-2 sm:min-w-52">
            <Label htmlFor="commercial-scope">Âmbito</Label>
            <select id="commercial-scope" className={commercialSelectClass} value={storeId}
              onChange={event => setScope({ userId, storeId: event.target.value })}>
              <option value="">Conta</option>
              {stores.data?.map(store => <option key={store.id} value={store.id}>{store.name}</option>)}
            </select>
            {stores.isError && (
              <Button variant="link" size="sm" className="justify-start px-0" onClick={() => void stores.refetch()}>
                Recarregar Stores
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <CommercialQueryState pending={access.isPending}
            error={access.isError ? commercialError(access.error, "Não foi possível carregar o acesso comercial.") : null}
            retry={() => void access.refetch()} />
          {access.data && !access.isError && (
            <>
              {access.data.featureCodes.length > 0 ? (
                <ul className="flex flex-wrap gap-2">
                  {access.data.featureCodes.map(code => (
                    <li key={code}><Badge variant="secondary">{featureNames[code] ?? code}</Badge></li>
                  ))}
                </ul>
              ) : <p className="text-sm text-muted-foreground">Sem recursos ativos neste âmbito.</p>}
              {access.data.sources.length > 0 && (
                <ul className="divide-y rounded-lg border">
                  {access.data.sources.map(source => (
                    <li key={source.licenseId ?? source.planCode} className="flex flex-wrap items-center gap-2 px-3 py-2 text-sm">
                      <span className="font-medium">{source.planCode === "FREE" ? "XPAY Free" : source.planCode}</span>
                      <Badge variant="outline">v{source.version}</Badge>
                      <span className="text-muted-foreground">{source.licenseId ? "Licença ativa" : "Acesso incluído"}</span>
                    </li>
                  ))}
                </ul>
              )}
              {mayExport && userId && (
                <Button variant="outline" disabled={catalog.isPending} onClick={() => catalog.mutate(userId)}>
                  <Download aria-hidden="true" className="size-4" />
                  {catalog.isPending ? "A exportar…" : "Exportar catálogo em JSON"}
                </Button>
              )}
            </>
          )}
        </CardContent>
      </Card>
      <section className="space-y-3" aria-labelledby="commercial-plans">
        <h2 id="commercial-plans" className="text-lg font-semibold">Catálogo de planos</h2>
        <CommercialQueryState pending={plans.isPending}
          error={plans.isError ? commercialError(plans.error, "Não foi possível carregar os planos.") : null}
          retry={() => void plans.refetch()} />
        {plans.data && !plans.isError && (
          <>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {plans.data.map(plan => (
                <Card key={plan.code}>
                  <CardHeader>
                    <CardTitle>{plan.name}</CardTitle>
                    <CardDescription>{billingNames[plan.billingKind]} · v{plan.version}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-1.5 text-sm text-muted-foreground">
                      {plan.featureCodes.map(code => <li key={code}>{featureNames[code] ?? code}</li>)}
                    </ul>
                  </CardContent>
                </Card>
              ))}
            </div>
            {plans.data.length === 0 && <p className="text-sm text-muted-foreground">Sem planos nesta página.</p>}
            <CommercialPager offset={plansOffset} count={plans.data.length} onChange={setPlansOffset} />
          </>
        )}
      </section>
    </div>
  );
}
