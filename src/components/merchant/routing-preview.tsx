"use client";

import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { ArrowDown, ArrowRight, GitBranch, Landmark, Store as StoreIcon } from "lucide-react";

import { EmptyState, ErrorState, PageHeader } from "@/components/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useStores } from "@/hooks/queries";
import { requestData } from "@/lib/api/client";

const methods = [
  ["card", "Cartão"],
  ["pix", "PIX"],
  ["mb_way", "MB WAY"],
  ["multibanco", "Multibanco"],
  ["bizum", "Bizum"],
  ["apple_pay", "Apple Pay"],
  ["google_pay", "Google Pay"],
  ["klarna", "Klarna"],
  ["bancontact", "Bancontact"],
  ["blik", "BLIK"],
  ["eps", "EPS"],
  ["amazon_pay", "Amazon Pay"],
] as const;

const reasons = {
  route_configured: "Uma configuração ativa do cofre corresponde à regra.",
  store_inactive: "A Store está inativa. O checkout não selecionaria um gateway.",
  method_not_configured: "Este método não tem regra configurada para a Store.",
  method_not_supported: "O checkout não tem um adaptador para este método.",
  provider_not_supported: "O checkout não tem um adaptador para o provedor configurado.",
  active_vault_missing: "A regra existe, mas não há uma configuração ativa de gateway correspondente.",
};

const scopes = {
  store: "Cofre da Store",
  merchant: "Cofre do merchant",
  platform: "Cofre da plataforma",
};

interface Preview {
  method: string;
  configuredProvider: string | null;
  selectedProvider: string | null;
  source: keyof typeof scopes | null;
  reason: keyof typeof reasons;
}

const selectClassName = "h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60";

export default function CheckoutRoutingPreview() {
  const stores = useStores();
  const [chosenStoreId, setChosenStoreId] = useState("");
  const [method, setMethod] = useState("card");
  const store = stores.data?.find((item) => item.id === chosenStoreId) ?? stores.data?.[0];

  const simulation = useMutation({
    mutationFn: ({ storeId, method }: { storeId: string; method: string }) => requestData<Preview>({
      url: `stores/${storeId}/routing-preview`,
      method: "GET",
      params: { method },
    }),
  });

  function simulate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (store && !simulation.isPending) simulation.mutate({ storeId: store.id, method });
  }

  const currentSimulation = simulation.variables?.storeId === store?.id && simulation.variables?.method === method;
  const result = currentSimulation ? simulation.data : undefined;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Roteamento do checkout"
        description="Inspecione a regra por Store e método de pagamento."
        actions={<Badge variant="outline" className="border-primary/35 text-primary">Somente leitura</Badge>}
      />
      {stores.isLoading ? <Skeleton className="h-52 rounded-xl" /> : stores.isError ? (
        <ErrorState message="Não foi possível carregar as Stores." onRetry={() => stores.refetch()} />
      ) : !store ? (
        <EmptyState title="Nenhuma Store disponível" description="Crie uma Store para inspecionar suas regras de checkout." />
      ) : (
        <>
          <Card className="gap-0 p-5 sm:p-6">
            <form onSubmit={simulate} className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
              <div className="space-y-2">
                <Label htmlFor="routing-store">Store</Label>
                <select id="routing-store" className={selectClassName} value={store.id} onChange={(event) => setChosenStoreId(event.target.value)}>
                  {stores.data?.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="routing-method">Método de pagamento</Label>
                <select id="routing-method" className={selectClassName} value={method} onChange={(event) => setMethod(event.target.value)}>
                  {methods.map(([value, title]) => <option key={value} value={value}>{title}</option>)}
                </select>
              </div>
              <Button type="submit" disabled={simulation.isPending} className="min-h-10">
                <GitBranch aria-hidden="true" /> {simulation.isPending ? "Consultando…" : "Simular rota"}
              </Button>
            </form>
            <p className="mt-4 text-sm text-muted-foreground">
              A consulta usa a configuração do checkout. A confirmação de disponibilidade e a autorização dependem do provedor.
            </p>
          </Card>
          {currentSimulation && simulation.isError && (
            <ErrorState message="Não foi possível consultar esta rota." onRetry={() => simulation.mutate({ storeId: store.id, method })} />
          )}
          {result && (
            <Card className="gap-4 p-5 sm:p-6" aria-live="polite">
              <div className="space-y-1">
                <h2 className="font-semibold">{result.selectedProvider ? "Configuração encontrada" : "Sem rota ativa"}</h2>
                <p className="text-sm text-muted-foreground">{reasons[result.reason]}</p>
              </div>
              <ol className="grid items-center gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)]">
                <RouteStep label="Store" value={store.name} icon={StoreIcon} />
                <RouteArrow />
                <RouteStep label="Regra selecionada" value={result.configuredProvider ?? "Sem configuração"} icon={GitBranch} />
                <RouteArrow />
                <RouteStep label={result.source ? scopes[result.source] : "Gateway"} value={result.selectedProvider ?? "Indisponível"} icon={Landmark} />
              </ol>
            </Card>
          )}
        </>
      )}
    </div>
  );
}

function RouteStep({ label, value, icon: Icon }: { label: string; value: string; icon: typeof GitBranch }) {
  return (
    <li className="min-w-0 rounded-lg border bg-muted/35 p-3">
      <Icon aria-hidden="true" className="mb-2 size-4 text-primary" />
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 font-mono text-sm font-medium wrap-anywhere">{value}</p>
    </li>
  );
}

function RouteArrow() {
  return (
    <li aria-hidden="true" className="justify-self-center text-muted-foreground">
      <ArrowRight className="hidden size-4 sm:block" />
      <ArrowDown className="size-4 sm:hidden" />
    </li>
  );
}
