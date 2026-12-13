"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileUp } from "lucide-react";
import { PageHeader } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useStores } from "@/hooks/queries";
import { requestData } from "@/lib/api/client";
import { useT } from "@/lib/i18n";

const example = [
  "provider,external_id,status,amount_minor,currency,occurred_at",
  "demo_card,DEMO-001,succeeded,1250,EUR,2026-01-01T12:00:00Z",
  "demo_bank,DEMO-002,pending,900,BRL,2026-01-01T12:05:00Z",
].join("\n");
const csvLimit = 16_384;

type Observation = {
  id: string;
  provider: string;
  externalId: string;
  source: "manual_demo_csv";
  status: string;
  amountMinor: number;
  currency: string;
  occurredAt: string;
};

type ImportResult = { inserted: number; duplicates: number };

function readableError(error: unknown, fallback: string) {
  return error && typeof error === "object" && "message" in error && typeof error.message === "string"
    ? error.message : fallback;
}

function reportedAmount(item: Observation) {
  const amount = item.amountMinor / (item.currency === "JPY" ? 1 : 100);
  return new Intl.NumberFormat(undefined, { style: "currency", currency: item.currency }).format(amount);
}

export default function ObserverPage() {
  const t = useT();
  const queryClient = useQueryClient();
  const storeQuery = useStores();
  const [selection, setSelection] = useState("");
  const [csv, setCsv] = useState("");
  const [fileError, setFileError] = useState("");
  const store = storeQuery.data?.find(item => item.id === selection) ?? storeQuery.data?.[0];
  const storeId = store?.id ?? "";

  const observations = useQuery({
    queryKey: ["observer-demo", storeId],
    queryFn: () => requestData<Observation[]>({ url: "observer/observations", params: { storeId } }),
    enabled: Boolean(storeId),
    retry: false,
  });

  const importer = useMutation({
    mutationFn: (input: { storeId: string; csv: string }) =>
      requestData<ImportResult>({ url: "observer/import", method: "POST", data: input }),
    onSuccess: (_data, input) => {
      void queryClient.invalidateQueries({ queryKey: ["observer-demo", input.storeId] });
    },
  });

  async function readFile(file: File | undefined) {
    if (!file) return;
    setFileError("");
    if (file.size > csvLimit) {
      setFileError("Choose a CSV file up to 16 KB.");
      return;
    }
    try {
      setCsv(await file.text());
    } catch {
      setFileError("Unable to read the CSV file.");
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (store?.status === "active" && csv.trim() && !importer.isPending) importer.mutate({ storeId, csv });
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t("nav.observer")}
        description="Inspect synthetic external payment reports for one store at a time." />
      <Card className="gap-4 p-5">
        <div>
          <h2 className="text-base font-semibold">Demo observations</h2>
          <p className="mt-1 text-sm text-muted-foreground">Import sample records to explore Observer. These records do not affect XPAY payments or balances.</p>
        </div>
        {storeQuery.isError ? <p role="alert" className="text-sm text-destructive">Unable to load stores.</p> :
          storeQuery.isLoading ? <p role="status" className="text-sm">Loading stores…</p> :
          !storeQuery.data?.length ? <p className="text-sm">Create a store before importing demo observations.</p> : (
            <Label className="grid gap-2">
              Store
              <select className="h-9 w-full max-w-sm rounded-md border border-input bg-background px-3 text-sm"
                value={storeId} disabled={importer.isPending}
                onChange={event => { setSelection(event.target.value); importer.reset(); }}>
                {storeQuery.data.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </Label>
          )}
        {observations.isLoading && <p role="status" className="text-sm">Loading observations…</p>}
        {observations.isError && (
          <p role="alert" className="text-sm text-destructive">{readableError(observations.error, "Unable to read demo observations.")}</p>
        )}
        {store && observations.isSuccess && store.status !== "active" && (
          <p className="text-sm text-muted-foreground">This store is inactive. Its imported observations remain available.</p>
        )}
        {store?.status === "active" && observations.isSuccess && (
          <form onSubmit={submit} className="grid gap-3">
            <Label className="grid gap-2">Demo CSV file
              <Input type="file" className="max-w-sm" accept=".csv,text/csv" disabled={importer.isPending}
                onChange={event => { void readFile(event.target.files?.[0]); event.currentTarget.value = ""; }} />
            </Label>
            {fileError && <p role="alert" className="text-sm text-destructive">{fileError}</p>}
            <Label className="grid gap-2">CSV data
              <Textarea value={csv} onChange={event => setCsv(event.target.value)} className="min-h-32 font-mono text-xs"
                maxLength={csvLimit} disabled={importer.isPending} spellCheck={false} required />
            </Label>
            <p className="text-xs text-muted-foreground">Up to 100 rows per import. Use the sample format and synthetic records only.</p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" disabled={importer.isPending} onClick={() => { setFileError(""); setCsv(example); }}>
                Fill with sample CSV
              </Button>
              <Button type="submit" disabled={!csv.trim() || importer.isPending}>
                <FileUp className="size-4" /> {importer.isPending ? "Importing…" : "Import demo observations"}
              </Button>
            </div>
            {importer.isError && <p role="alert" className="text-sm text-destructive">{readableError(importer.error, "Unable to import demo observations.")}</p>}
            {importer.data && <p role="status" className="text-sm">{importer.data.inserted} new · {importer.data.duplicates} already present</p>}
          </form>
        )}
      </Card>
      {observations.isSuccess && (
        <Card className="gap-3 p-5">
          <h2 className="text-base font-semibold">Latest demo observations</h2>
          {observations.data.length ? (
            <div className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-ring" tabIndex={0} role="region" aria-label="Latest demo observations">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="text-muted-foreground">
                  <tr><th className="p-2">External ID</th><th className="p-2">Demo provider</th><th className="p-2">Source</th><th className="p-2">Status</th><th className="p-2">Reported amount</th><th className="p-2">Occurred</th></tr>
                </thead>
                <tbody className="divide-y">
                  {observations.data.map(item => (
                    <tr key={item.id}>
                      <td className="p-2 font-mono">{item.externalId}</td>
                      <td className="p-2">{item.provider === "demo_card" ? "Demo card" : "Demo bank"}</td>
                      <td className="p-2">Manual demo CSV</td>
                      <td className="p-2 capitalize">{item.status}</td>
                      <td className="p-2 tabular-nums">{reportedAmount(item)}</td>
                      <td className="p-2">{new Date(item.occurredAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="text-sm text-muted-foreground">No demo observations for this store.</p>}
        </Card>
      )}
    </div>
  );
}
