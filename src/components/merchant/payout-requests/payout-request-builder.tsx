"use client";

import * as React from "react";
import { Loader2, Save, Send } from "lucide-react";
import {
  useCreatePayoutRequest,
  useFinanceStores,
  usePayoutFundingOptions,
  useRequestPayoutManager,
} from "@/hooks/queries";
import { useT } from "@/lib/i18n";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatCurrency } from "@/lib/utils";
import { toast } from "sonner";

interface PayoutRequestBuilderProps {
  onSaved: () => void;
  onCancelled: () => void;
}

export function PayoutRequestBuilder({ onSaved, onCancelled }: PayoutRequestBuilderProps) {
  const t = useT();
  const storeFieldId = React.useId();
  const [storeId, setStoreId] = React.useState("");
  const [amountText, setAmountText] = React.useState("");
  const [externalReference, setExternalReference] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const currency = "EUR";
  const { data: stores, isLoading: storesLoading } = useFinanceStores(currency);
  const { data: funding, isFetching: fundingLoading, isError: fundingError } = usePayoutFundingOptions(storeId || null, currency);
  const create = useCreatePayoutRequest();
  const requestManager = useRequestPayoutManager();

  const amount = Number(amountText);
  const available = funding?.availableBalance;
  const busy = create.isPending || requestManager.isPending;
  const validAmount = /^\d+(?:\.\d{1,2})?$/.test(amountText) && amount > 0
    && typeof available === "number" && amount <= available;
  const canSave = !!storeId && validAmount && !busy && !fundingLoading && !fundingError;

  async function save(submit: boolean) {
    if (!canSave) return;
    let draft;
    try {
      draft = await create.mutateAsync({
        storeId,
        currency,
        amount,
        externalReference: externalReference.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      if (submit) {
        await requestManager.mutateAsync({ id: draft.id, expectedVersion: draft.version });
      }
      toast.success(t(submit ? "pr.requestForwarded" : "pr.draftSaved"));
      onSaved();
    } catch (error) {
      const code = (error as { code?: string }).code;
      toast.error(t(code === "INSUFFICIENT_AVAILABLE_BALANCE" ? "pr.insufficientBalance" : "pr.authorizationDenied"));
      if (draft) onSaved();
    }
  }

  return (
    <Card className="border-border/60 bg-card/60 p-5 backdrop-blur-xl">
      <form className="space-y-4" onSubmit={event => { event.preventDefault(); void save(false); }}>
        <h3 className="text-sm font-semibold">{t("pr.newRequest")}</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1 text-xs">
            <label htmlFor={storeFieldId}>{t("pr.store")}</label>
            <select
              id={storeFieldId}
              value={storeId}
              onChange={event => { setStoreId(event.target.value); setAmountText(""); }}
              disabled={storesLoading || busy}
              className="block h-9 w-full rounded-md border border-input bg-background px-3"
            >
              <option value="">{t("pr.selectStore")}</option>
              {(stores?.stores ?? []).map(store => (
                <option key={store.storeId} value={store.storeId}>{store.storeName}</option>
              ))}
            </select>
          </div>
          <label className="space-y-1 text-xs">
            <span>{t("pr.amountToUse")}</span>
            <Input
              type="number"
              min="0.01"
              step="0.01"
              max={available}
              value={amountText}
              onChange={event => setAmountText(event.target.value)}
              disabled={!storeId || fundingLoading || fundingError || busy}
            />
          </label>
          <label className="space-y-1 text-xs">
            <span>{t("pr.externalRef")}</span>
            <Input value={externalReference} onChange={event => setExternalReference(event.target.value)} />
          </label>
          <label className="space-y-1 text-xs">
            <span>{t("pr.notes")}</span>
            <Input value={notes} onChange={event => setNotes(event.target.value)} />
          </label>
        </div>
        <div role="status" className="text-xs text-muted-foreground">
          {fundingLoading && <Loader2 className="size-4 animate-spin" />}
          {!fundingLoading && fundingError && t("pr.featureUnavailable")}
          {!fundingLoading && !fundingError && typeof available === "number" && (
            <>{t("pr.availableBalance")} · {formatCurrency(available, currency)}</>
          )}
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onCancelled}>{t("common.cancel")}</Button>
          <Button type="submit" variant="outline" size="sm" disabled={!canSave}>
            <Save className="size-3.5" />{t("pr.saveDraft")}
          </Button>
          <Button type="button" size="sm" onClick={() => void save(true)} disabled={!canSave}>
            <Send className="size-3.5" />{t("pr.requestManager")}
          </Button>
        </div>
      </form>
    </Card>
  );
}
