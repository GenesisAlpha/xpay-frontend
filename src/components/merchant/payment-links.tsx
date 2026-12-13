"use client";

import { useState, type FormEvent } from "react";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { ArrowUpRight, Copy, Link2, Pencil, Plus, QrCode, Share2 } from "lucide-react";
import { toast } from "sonner";
import { usePaymentLinks, useStores } from "@/hooks/queries";
import { PageHeader, EmptyState } from "@/components/shared";
import { useT } from "@/lib/i18n";
import { xpApi, type CreatePaymentLink, type ManagedPaymentLink } from "@/lib/api/xpApi";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

type Form = {
  storeId: string;
  kind: CreatePaymentLink["kind"];
  variable: boolean;
  name: string;
  description: string;
  reference: string;
  amount: string;
  min: string;
  max: string;
  maxUses: string;
  expires: string;
};

const initialForm: Form = {
  storeId: "", kind: "fixed", variable: false, name: "", description: "", reference: "",
  amount: "", min: "", max: "", maxUses: "", expires: "",
};

function parseMinor(value: string, digits: number) {
  const normalized = value.trim().replace(",", ".");
  if (!(digits === 0 ? /^\d+$/ : /^\d+(?:\.\d{1,2})?$/).test(normalized)) return null;
  const [whole, fraction = ""] = normalized.split(".");
  const number = Number(whole + fraction.padEnd(digits, "0"));
  return Number.isSafeInteger(number) && number >= 50 ? number : null;
}

function formatAmount(value: number, link: ManagedPaymentLink) {
  return new Intl.NumberFormat(undefined, {
    style: "currency", currency: link.currency,
    minimumFractionDigits: link.fractionDigits, maximumFractionDigits: link.fractionDigits,
  }).format(value / 10 ** link.fractionDigits);
}

function amountLabel(link: ManagedPaymentLink) {
  if (link.amountMinor !== null) return formatAmount(link.amountMinor, link);
  return `${formatAmount(link.minAmountMinor ?? 0, link)} – ${formatAmount(link.maxAmountMinor ?? 0, link)}`;
}

function errorText(error: unknown, fallback: string) {
  return typeof error === "object" && error !== null && "message" in error && typeof error.message === "string"
    ? error.message : fallback;
}

async function share(link: ManagedPaymentLink) {
  try {
    if (navigator.share) await navigator.share({ title: link.name, url: link.url });
    else {
      await navigator.clipboard.writeText(link.url);
      toast.success("Link copied");
    }
  } catch (error) {
    if (!(error instanceof DOMException && error.name === "AbortError")) toast.error("Unable to share link");
  }
}

export default function PaymentLinksPage() {
  const t = useT();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const query = usePaymentLinks(page);
  const storeQuery = useStores();
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [edit, setEdit] = useState<ManagedPaymentLink | null>(null);
  const [formError, setFormError] = useState("");
  const stores = (storeQuery.data ?? []).filter(store => store.status === "active");
  const store = stores.find(item => item.id === form.storeId);
  const links = query.data?.items ?? [];
  const pages = Math.max(1, Math.ceil((query.data?.total ?? 0) / (query.data?.limit ?? 50)));

  const createMutation = useMutation({
    mutationFn: xpApi.paymentLinks.create,
    onSuccess: () => {
      setCreating(false);
      setPage(1);
      void queryClient.invalidateQueries({ queryKey: ["payment-links"] });
      toast.success("Payment link created");
    },
    onError: (error) => setFormError(errorText(error, "Unable to create the payment link.")),
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Parameters<typeof xpApi.paymentLinks.update>[1] }) =>
      xpApi.paymentLinks.update(id, data),
    onSuccess: () => {
      setEdit(null);
      void queryClient.invalidateQueries({ queryKey: ["payment-links"] });
      toast.success("Payment link updated");
    },
    onError: (error) => toast.error(errorText(error, "Unable to update the payment link.")),
  });

  function startCreate() {
    setForm({ ...initialForm, storeId: stores[0]?.id ?? "" });
    setFormError("");
    setCreating(true);
  }

  function change<K extends keyof Form>(field: K, value: Form[K]) {
    setForm(current => ({ ...current, [field]: value }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!store || createMutation.isPending) return;
    setFormError("");
    const timestamp = form.expires ? new Date(form.expires) : null;
    if (timestamp && (!Number.isFinite(timestamp.getTime()) || timestamp <= new Date())) {
      setFormError("Choose a future expiration.");
      return;
    }

    const digits = store.paymentLinkFractionDigits ?? 2;
    const variable = form.kind === "fixed" && form.variable;
    const amount = parseMinor(form.amount, digits);
    const min = parseMinor(form.min, digits);
    const max = parseMinor(form.max, digits);
    const maxUses = form.kind === "fixed" && form.maxUses ? Number(form.maxUses) : undefined;

    if (variable ? min === null || max === null || max < min : amount === null) {
      setFormError("Enter valid amounts. The smallest allowed amount is 50 minor units.");
      return;
    }

    createMutation.mutate({
      storeId: store.id, name: form.name, currency: store.currency, kind: form.kind,
      description: form.description || undefined, externalReference: form.reference || undefined,
      expiresAt: timestamp?.toISOString(), maxUses,
      ...(variable ? { minAmountMinor: min!, maxAmountMinor: max! } : { amountMinor: amount! }),
    });
  }

  const selector = "h-9 w-full rounded-md border border-input bg-background px-3 text-sm";
  const numberMode = (store?.paymentLinkFractionDigits ?? 2) === 0 ? "numeric" : "decimal";

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t("nav.paymentLinks")} description="Create and manage hosted checkout links."
        actions={<Button size="sm" onClick={startCreate} disabled={query.isLoading || query.isError || !stores.length}>
          <Plus className="size-4" /> Create link
        </Button>} />

      <Card className="gap-0 border-border/60 p-5">
        {query.isLoading ? <Skeleton className="h-32 w-full" /> : query.isError ? (
          <div className="py-6">
            <p role="alert" className="text-sm text-muted-foreground">{errorText(query.error, "Unable to load payment links.")}</p>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => void query.refetch()}>Retry</Button>
          </div>
        ) : links.length === 0 ? (
          <EmptyState icon={Link2} title="No payment links yet"
            description={stores.length ? "Create a link for an active store." : "An active store is required to create payment links."} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] text-left text-sm">
              <thead className="border-b text-xs text-muted-foreground">
                <tr>
                  <th className="py-3 font-medium">Name / Store</th><th className="py-3 font-medium">Amount</th>
                  <th className="py-3 font-medium">Status</th><th className="py-3 font-medium">Sessions</th>
                  <th className="py-3 font-medium">Paid</th><th className="py-3 font-medium">Expires</th>
                  <th className="py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {links.map(link => (
                  <tr key={link.id}>
                    <td className="py-3 pr-4">
                      <p className="font-medium">{link.name}</p>
                      <p className="text-xs text-muted-foreground">{link.storeName} · {link.kind === "dynamic" ? "Single use" : "Reusable"}</p>
                    </td>
                    <td className="py-3 pr-4">{amountLabel(link)}</td>
                    <td className="py-3 capitalize">{link.status}</td>
                    <td className="py-3 tabular-nums">{link.uses}{link.maxUses !== null ? ` / ${link.maxUses}` : ""}</td>
                    <td className="py-3 tabular-nums">{link.conversions}</td>
                    <td className="py-3">{link.expiresAt ? new Date(link.expiresAt).toLocaleString() : "—"}</td>
                    <td className="py-3">
                      <div className="flex justify-end gap-1">
                        <Button asChild variant="ghost" size="icon">
                          <a href={link.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${link.name}`}>
                            <ArrowUpRight className="size-4" />
                          </a>
                        </Button>
                        <Button variant="ghost" size="icon" aria-label={`Copy ${link.name} URL`} onClick={() => {
                          void navigator.clipboard.writeText(link.url).then(() => toast.success("Link copied"), () => toast.error("Unable to copy link"));
                        }}><Copy className="size-4" /></Button>
                        <Button variant="ghost" size="icon" aria-label={`Share ${link.name}`} onClick={() => void share(link)}>
                          <Share2 className="size-4" />
                        </Button>
                        <Button asChild variant="ghost" size="icon">
                          <a href={`${link.url}/qr`} target="_blank" rel="noopener noreferrer" aria-label={`Show ${link.name} QR code`}>
                            <QrCode className="size-4" />
                          </a>
                        </Button>
                        <Button variant="ghost" size="icon" aria-label={`Edit ${link.name}`} onClick={() => setEdit(link)}>
                          <Pencil className="size-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!query.isError && pages > 1 && (
          <div className="mt-4 flex items-center justify-end gap-3 text-sm">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(value => value - 1)}>Previous</Button>
            <span>Page {page} of {pages}</span>
            <Button size="sm" variant="outline" disabled={page >= pages} onClick={() => setPage(value => value + 1)}>Next</Button>
          </div>
        )}
      </Card>

      <Dialog open={creating} onOpenChange={(open) => { if (!createMutation.isPending) setCreating(open); }}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader><DialogTitle>Create payment link</DialogTitle>
            <DialogDescription>A single-use link is reserved by its first checkout session. Reusable links create a new session per redemption.</DialogDescription>
          </DialogHeader>
          <form className="grid gap-4" onSubmit={submit}>
            <Label className="grid gap-2">Store
              <select value={form.storeId} onChange={e => change("storeId", e.target.value)} className={selector} required>
                {stores.map(item => <option value={item.id} key={item.id}>{item.name} ({item.currency})</option>)}
              </select>
            </Label>
            <Label className="grid gap-2">Link type
              <select value={form.kind} onChange={e => change("kind", e.target.value as Form["kind"])} className={selector}>
                <option value="fixed">Reusable</option><option value="dynamic">Single use</option>
              </select>
            </Label>
            <Label className="grid gap-2">Name <Input value={form.name} onChange={e => change("name", e.target.value)} maxLength={120} required /></Label>
            <Label className="grid gap-2">Description <Input value={form.description} onChange={e => change("description", e.target.value)} maxLength={500} /></Label>
            <Label className="grid gap-2">External reference <Input value={form.reference} onChange={e => change("reference", e.target.value)} maxLength={128} /></Label>
            {form.kind === "fixed" && (
              <Label className="flex gap-2">
                <input type="checkbox" checked={form.variable} onChange={e => change("variable", e.target.checked)} />
                Let the customer choose the amount
              </Label>
            )}
            {form.kind === "fixed" && form.variable ? (
              <div className="grid grid-cols-2 gap-3">
                <Label className="grid gap-2">Minimum ({store?.currency}) <Input inputMode={numberMode} value={form.min} onChange={e => change("min", e.target.value)} required /></Label>
                <Label className="grid gap-2">Maximum ({store?.currency}) <Input inputMode={numberMode} value={form.max} onChange={e => change("max", e.target.value)} required /></Label>
              </div>
            ) : <Label className="grid gap-2">Amount ({store?.currency})
              <Input inputMode={numberMode} value={form.amount} onChange={e => change("amount", e.target.value)} required />
            </Label>}
            <Label className="grid gap-2">Expiration {form.kind === "fixed" && "(optional)"}
              <Input type="datetime-local" value={form.expires} onChange={e => change("expires", e.target.value)} required={form.kind === "dynamic"} />
            </Label>
            {form.kind === "fixed" && <Label className="grid gap-2">Maximum sessions (optional)
              <Input type="number" min={1} max={1000000} value={form.maxUses} onChange={e => change("maxUses", e.target.value)} />
            </Label>}
            {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
            <Button type="submit" disabled={!store || createMutation.isPending}>{createMutation.isPending ? "Creating…" : "Create link"}</Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!edit} onOpenChange={(open) => { if (!open && !updateMutation.isPending) setEdit(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit payment link</DialogTitle>
            <DialogDescription>Update its description or stop new checkouts. Existing sessions retain their original amounts.</DialogDescription>
          </DialogHeader>
          {edit && <form className="grid gap-4" onSubmit={(event) => {
            event.preventDefault();
            updateMutation.mutate({ id: edit.id, data: { name: edit.name, description: edit.description ?? "", active: edit.active } });
          }}>
            <Label className="grid gap-2">Name <Input value={edit.name} onChange={e => setEdit({ ...edit, name: e.target.value })} maxLength={120} required /></Label>
            <Label className="grid gap-2">Description <Input value={edit.description ?? ""} onChange={e => setEdit({ ...edit, description: e.target.value })} maxLength={500} /></Label>
            <Label className="flex gap-2"><input type="checkbox" checked={edit.active} onChange={e => setEdit({ ...edit, active: e.target.checked })} /> Accept new sessions</Label>
            <Button type="submit" disabled={updateMutation.isPending}>Save changes</Button>
          </form>}
        </DialogContent>
      </Dialog>

    </div>
  );
}
