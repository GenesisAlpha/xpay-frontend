"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared";
import {
  billingNames, commercialError, CommercialPager, CommercialQueryState, commercialSelectClass, featureNames,
} from "@/components/shared/commercial-ui";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  commercialApi, commercialBillingKinds, commercialFeatureCodes, commercialPageSize,
  type BillingKind, type CommercialLicense, type CommercialPlan, type FeatureCode,
  type GrantInput, type LicenseStatus, type PlanInput,
} from "@/lib/api/commercial";
import { formatDateFull } from "@/lib/utils";
import { useAuth } from "@/stores/auth";

const licenseStatusNames: Record<LicenseStatus, string> = {
  ACTIVE: "Ativa", SUSPENDED: "Suspensa", REVOKED: "Revogada",
};
const eventNames: Record<string, string> = {
  PLAN_PUBLISHED: "Plano publicado",
  LICENSE_GRANTED: "Licença concedida",
  LICENSE_STATUS_CHANGED: "Estado da licença atualizado",
};

const initialPlan: PlanInput = { code: "", name: "", billingKind: "TRIAL", featureCodes: [] };
const planKey = (plan: CommercialPlan) => `${plan.code}:${plan.version}`;

export default function AdminCommercialPage() {
  const actorId = useAuth(state => state.user?.id);
  if (!actorId) return null;

  return (
    <div className="space-y-6">
      <PageHeader title="Planos e licenças"
        description="Publique versões de planos, conceda licenças e consulte o histórico de alterações." />
      <Tabs key={actorId} defaultValue="plans" className="gap-4">
        <TabsList aria-label="Administração comercial" className="max-w-full">
          <TabsTrigger value="plans">Planos</TabsTrigger>
          <TabsTrigger value="licenses">Licenças</TabsTrigger>
          <TabsTrigger value="audit">Auditoria</TabsTrigger>
        </TabsList>
        <TabsContent value="plans"><PlansPanel actorId={actorId} /></TabsContent>
        <TabsContent value="licenses"><LicensesPanel actorId={actorId} /></TabsContent>
        <TabsContent value="audit"><AuditPanel actorId={actorId} /></TabsContent>
      </Tabs>
    </div>
  );
}

function Field({ label, id, children }: { label: string; id: string; children: ReactNode }) {
  return (
    <div className="grid min-w-0 gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

function licenseStatus(license: CommercialLicense) {
  if (license.status !== "ACTIVE") return licenseStatusNames[license.status];
  const now = Date.now();
  if (license.validUntil && Date.parse(license.validUntil) <= now) return "Expirada";
  if (Date.parse(license.validFrom) > now) return "Agendada";
  return licenseStatusNames.ACTIVE;
}

function PlansPanel({ actorId }: { actorId: string }) {
  const queryClient = useQueryClient();
  const [offset, setOffset] = useState(0);
  const [input, setInput] = useState<PlanInput>(initialPlan);
  const plans = useQuery({
    queryKey: ["commercial", "admin-plans", actorId, offset],
    queryFn: () => commercialApi.admin.listPlans(offset),
  });
  const publish = useMutation({
    mutationFn: commercialApi.admin.publishPlan,
    onSuccess: plan => {
      setInput(initialPlan);
      setOffset(0);
      void queryClient.invalidateQueries({ queryKey: ["commercial"] });
      toast.success(`${plan.name} v${plan.version} publicado`);
    },
    onError: error => toast.error(commercialError(error, "Não foi possível publicar o plano.")),
  });

  function toggleFeature(feature: FeatureCode, checked: boolean) {
    setInput(previous => ({
      ...previous,
      featureCodes: checked ? [...previous.featureCodes, feature] : previous.featureCodes.filter(code => code !== feature),
    }));
  }

  function publishPlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = input.code.trim().toUpperCase();
    publish.mutate({ ...input, name: input.name.trim(), code, billingKind: code === "FREE" ? "FREE" : input.billingKind });
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
      <Card>
        <CardHeader><CardTitle>Publicar versão de plano</CardTitle></CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={publishPlan}>
            <Field label="Código" id="commercial-plan-code">
              <Input id="commercial-plan-code" value={input.code} required maxLength={40}
                pattern="[a-zA-Z][a-zA-Z0-9_\-]{1,39}" placeholder="COMMERCE"
                onChange={event => setInput({ ...input, code: event.target.value })} />
            </Field>
            <Field label="Nome" id="commercial-plan-name">
              <Input id="commercial-plan-name" value={input.name} required maxLength={100}
                onChange={event => setInput({ ...input, name: event.target.value })} />
            </Field>
            <Field label="Modalidade" id="commercial-plan-kind">
              <select id="commercial-plan-kind" className={commercialSelectClass}
                value={input.code.trim().toUpperCase() === "FREE" ? "FREE" : input.billingKind}
                disabled={input.code.trim().toUpperCase() === "FREE"}
                onChange={event => setInput({ ...input, billingKind: event.target.value as BillingKind })}>
                {commercialBillingKinds.map(kind => <option key={kind} value={kind} disabled={kind === "FREE"}>{billingNames[kind]}</option>)}
              </select>
            </Field>
            <fieldset className="space-y-3 rounded-md border p-3">
              <legend className="px-1 text-sm font-medium">Recursos incluídos</legend>
              {commercialFeatureCodes.map(feature => (
                <label key={feature} className="flex items-start gap-2 text-sm">
                  <input className="mt-0.5 size-4 accent-primary" type="checkbox"
                    checked={input.featureCodes.includes(feature)}
                    onChange={event => toggleFeature(feature, event.target.checked)} />
                  {featureNames[feature]}
                </label>
              ))}
            </fieldset>
            <Button type="submit" disabled={plans.isError || publish.isPending || !input.name.trim() || input.featureCodes.length === 0}>
              {publish.isPending ? "A publicar…" : "Publicar versão"}
            </Button>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Versões publicadas</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <CommercialQueryState pending={plans.isPending}
            error={plans.isError ? commercialError(plans.error, "Não foi possível carregar o catálogo.") : null}
            retry={() => void plans.refetch()} />
          {plans.data && !plans.isError && (
            <>
              {plans.data.length > 0 ? <ul className="divide-y rounded-lg border">
                {plans.data.map(plan => (
                  <li key={planKey(plan)} className="space-y-1 p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="min-w-0 break-words text-sm font-medium">{plan.name}</span>
                      <Badge variant="outline">v{plan.version}</Badge>
                    </div>
                    <p className="break-words text-xs text-muted-foreground">{plan.code} · {billingNames[plan.billingKind]}</p>
                    <p className="text-xs text-muted-foreground">{plan.featureCodes.map(code => featureNames[code] ?? code).join(" · ")}</p>
                  </li>
                ))}
              </ul> : <p className="text-sm text-muted-foreground">Sem versões nesta página.</p>}
              <CommercialPager offset={offset} count={plans.data.length} onChange={setOffset} />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function LicensesPanel({ actorId }: { actorId: string }) {
  const queryClient = useQueryClient();
  const [searchDraft, setSearchDraft] = useState("");
  const [search, setSearch] = useState("");
  const [merchantPage, setMerchantPage] = useState(1);
  const [offset, setOffset] = useState(0);
  const [merchantId, setMerchantId] = useState("");
  const [storeId, setStoreId] = useState("");
  const [selectedPlanKey, setSelectedPlanKey] = useState("");
  const [validFrom, setValidFrom] = useState("");
  const [validUntil, setValidUntil] = useState("");
  const [revokeTarget, setRevokeTarget] = useState<CommercialLicense | null>(null);
  const merchants = useQuery({
    queryKey: ["commercial", "admin-merchants", actorId, search, merchantPage],
    queryFn: () => commercialApi.admin.merchants(search, merchantPage),
  });
  const merchant = merchants.data?.items.find(item => item.id === merchantId);
  const planOptions = useQuery({
    queryKey: ["commercial", "admin-plan-options", actorId],
    enabled: Boolean(merchant),
    queryFn: async () => {
      const results: CommercialPlan[] = [];
      for (let offset = 0; ; offset += commercialPageSize) {
        const page = await commercialApi.admin.listPlans(offset);
        results.push(...page.filter(plan => plan.code !== "FREE"));
        if (page.length < commercialPageSize) return results;
      }
    },
  });
  const selectedPlan = planOptions.data?.find(plan => planKey(plan) === selectedPlanKey);
  const licenses = useQuery({
    queryKey: ["commercial", "admin-licenses", actorId, merchantId, offset],
    queryFn: () => commercialApi.admin.licenses(merchantId, offset),
    enabled: Boolean(merchant),
  });
  const grant = useMutation({
    mutationFn: commercialApi.admin.grant,
    onSuccess: () => {
      setOffset(0);
      setValidFrom("");
      setValidUntil("");
      void queryClient.invalidateQueries({ queryKey: ["commercial"] });
      toast.success("Licença concedida");
    },
    onError: error => toast.error(commercialError(error, "Não foi possível conceder a licença.")),
  });
  const update = useMutation({
    mutationFn: ({ id, status }: { id: string; status: LicenseStatus }) => commercialApi.admin.setStatus(id, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["commercial"] });
      toast.success("Estado da licença atualizado");
    },
    onError: error => toast.error(commercialError(error, "Não foi possível atualizar a licença.")),
  });

  function selectMerchant(id: string) {
    setMerchantId(id);
    setStoreId("");
    setOffset(0);
  }

  function searchMerchants(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    selectMerchant("");
    setSearch(searchDraft.trim());
    setMerchantPage(1);
  }

  function grantLicense(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!merchant || !selectedPlan) return;
    const input: GrantInput = { merchantId: merchant.id, planCode: selectedPlan.code, planVersion: selectedPlan.version };
    if (storeId) input.storeId = storeId;
    if (validFrom) input.validFrom = new Date(validFrom).toISOString();
    if (validUntil) input.validUntil = new Date(validUntil).toISOString();
    grant.mutate(input);
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader><CardTitle>Merchant</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={searchMerchants} className="flex flex-wrap items-end gap-2">
            <div className="min-w-56 flex-1">
              <Field label="Pesquisar por nome ou e-mail" id="commercial-merchant-search">
                <Input id="commercial-merchant-search" value={searchDraft}
                  onChange={event => setSearchDraft(event.target.value)} />
              </Field>
            </div>
            <Button type="submit" variant="outline">Pesquisar</Button>
          </form>
          <CommercialQueryState pending={merchants.isPending}
            error={merchants.isError ? commercialError(merchants.error, "Não foi possível pesquisar merchants.") : null}
            retry={() => void merchants.refetch()} />
          {merchants.data && !merchants.isError && (
            <>
              <Field label="Selecionar merchant" id="commercial-merchant">
                <select id="commercial-merchant" className={commercialSelectClass} value={merchantId}
                  onChange={event => selectMerchant(event.target.value)}>
                  <option value="">{merchants.data.items.length ? "Selecionar" : "Nenhum merchant encontrado"}</option>
                  {merchants.data.items.map(item => <option key={item.id} value={item.id}>{item.name} · {item.email}</option>)}
                </select>
              </Field>
              {merchants.data.pagination.totalPages > 1 && (
                <nav className="flex flex-wrap justify-end gap-2" aria-label="Páginas de merchants">
                  <Button variant="outline" size="sm" disabled={merchantPage <= 1} onClick={() => {
                    selectMerchant(""); setMerchantPage(merchantPage - 1);
                  }}>Anterior</Button>
                  <Button variant="outline" size="sm" disabled={merchantPage >= merchants.data.pagination.totalPages} onClick={() => {
                    selectMerchant(""); setMerchantPage(merchantPage + 1);
                  }}>Seguinte</Button>
                </nav>
              )}
            </>
          )}
        </CardContent>
      </Card>
      {merchant && (
        <>
          <Card>
            <CardHeader><CardTitle>Conceder licença</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <CommercialQueryState pending={planOptions.isPending}
                error={planOptions.isError ? commercialError(planOptions.error, "Não foi possível listar planos.") : null}
                retry={() => void planOptions.refetch()} />
              {planOptions.data && !planOptions.isError && (planOptions.data.length ? (
                <form className="space-y-4" onSubmit={grantLicense}>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Plano e versão" id="commercial-grant-plan">
                      <select id="commercial-grant-plan" className={commercialSelectClass} required value={selectedPlanKey}
                        onChange={event => setSelectedPlanKey(event.target.value)}>
                        <option value="">Selecionar</option>
                        {planOptions.data.map(plan => (
                          <option key={planKey(plan)} value={planKey(plan)}>{plan.name} · {plan.code} · v{plan.version}</option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Âmbito" id="commercial-grant-store">
                      <select id="commercial-grant-store" className={commercialSelectClass} value={storeId}
                        onChange={event => setStoreId(event.target.value)}>
                        <option value="">Conta do merchant</option>
                        {merchant.stores.map(store => <option key={store.id} value={store.id}>{store.name} · {store.storeCode}</option>)}
                      </select>
                    </Field>
                    <Field label="Início da vigência (opcional)" id="commercial-grant-from">
                      <Input id="commercial-grant-from" type="datetime-local" value={validFrom}
                        onChange={event => setValidFrom(event.target.value)} />
                    </Field>
                    <Field label={selectedPlan?.billingKind === "TRIAL" ? "Fim da avaliação" : "Fim da vigência (opcional)"}
                      id="commercial-grant-until">
                      <Input id="commercial-grant-until" type="datetime-local" value={validUntil}
                        required={selectedPlan?.billingKind === "TRIAL"} min={validFrom || undefined}
                        onChange={event => setValidUntil(event.target.value)} />
                    </Field>
                  </div>
                  <Button type="submit" disabled={!selectedPlan || grant.isPending}>
                    {grant.isPending ? "A conceder…" : "Conceder licença"}
                  </Button>
                </form>
              ) : <p className="text-sm text-muted-foreground">Publique um plano para conceder uma licença.</p>)}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Licenças de {merchant.name}</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <CommercialQueryState pending={licenses.isPending}
                error={licenses.isError ? commercialError(licenses.error, "Não foi possível listar licenças.") : null}
                retry={() => void licenses.refetch()} />
              {licenses.data && !licenses.isError && (
                <>
                  {licenses.data.length > 0 ? (
                    <Table>
                      <TableHeader><TableRow>
                        <TableHead>Plano</TableHead><TableHead>Âmbito</TableHead><TableHead>Estado</TableHead>
                        <TableHead>Vigência</TableHead><TableHead>Ações</TableHead>
                      </TableRow></TableHeader>
                      <TableBody>
                        {licenses.data.map(license => (
                          <TableRow key={license.id}>
                            <TableCell>{license.planCode} · v{license.planVersion}</TableCell>
                            <TableCell>{license.storeId
                              ? merchant.stores.find(store => store.id === license.storeId)?.name ?? license.storeId
                              : "Conta"}</TableCell>
                            <TableCell><Badge variant="outline">{licenseStatus(license)}</Badge></TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {formatDateFull(license.validFrom, { withTime: true })}
                              {license.validUntil
                                ? <> — {formatDateFull(license.validUntil, { withTime: true })}</>
                                : <> · Sem fim definido</>}
                            </TableCell>
                            <TableCell>
                              {license.status !== "REVOKED" && (
                                <div className="flex flex-wrap gap-2">
                                  <Button size="sm" variant="outline" disabled={update.isPending} onClick={() => update.mutate({
                                    id: license.id, status: license.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE",
                                  })}>
                                    {license.status === "ACTIVE" ? "Suspender" : "Reativar"}
                                  </Button>
                                  <Button size="sm" variant="ghost" className="text-destructive" disabled={update.isPending}
                                    onClick={() => setRevokeTarget(license)}>Revogar</Button>
                                </div>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  ) : <p className="text-sm text-muted-foreground">Sem licenças nesta página.</p>}
                  <CommercialPager offset={offset} count={licenses.data.length} onChange={setOffset} />
                </>
              )}
            </CardContent>
          </Card>
        </>
      )}
      <AlertDialog open={Boolean(revokeTarget)} onOpenChange={open => { if (!open) setRevokeTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revogar licença?</AlertDialogTitle>
            <AlertDialogDescription>
              A licença de {revokeTarget?.planCode} deixa de conceder acesso. A revogação é definitiva.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => {
              if (revokeTarget) update.mutate({ id: revokeTarget.id, status: "REVOKED" });
            }}>Revogar licença</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function AuditPanel({ actorId }: { actorId: string }) {
  const [offset, setOffset] = useState(0);
  const audit = useQuery({
    queryKey: ["commercial", "admin-audit", actorId, offset],
    queryFn: () => commercialApi.admin.audit(offset),
  });

  return (
    <Card>
      <CardHeader><CardTitle>Histórico de alterações</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <CommercialQueryState pending={audit.isPending}
          error={audit.isError ? commercialError(audit.error, "Não foi possível carregar a auditoria.") : null}
          retry={() => void audit.refetch()} />
        {audit.data && !audit.isError && (
          <>
            {audit.data.length ? (
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Data</TableHead><TableHead>Ação</TableHead><TableHead>Referências</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {audit.data.map(event => (
                    <TableRow key={event.id}>
                      <TableCell>{formatDateFull(event.occurredAt, { withTime: true })}</TableCell>
                      <TableCell>{eventNames[event.action]}</TableCell>
                      <TableCell>
                        <details>
                          <summary className="cursor-pointer text-sm">Autor e evento</summary>
                          <p className="text-xs text-muted-foreground">Autor {event.actorId}</p>
                          <p className="text-xs text-muted-foreground">Alvo {event.targetId}</p>
                          <pre className="max-w-sm whitespace-pre-wrap break-all p-1 text-xs">{JSON.stringify(event.details, null, 2)}</pre>
                        </details>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : <p className="text-sm text-muted-foreground">Sem alterações nesta página.</p>}
            <CommercialPager offset={offset} count={audit.data.length} onChange={setOffset} />
          </>
        )}
      </CardContent>
    </Card>
  );
}
