"use client";

import { CircleAlert } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { commercialPageSize, type BillingKind, type FeatureCode } from "@/lib/api/commercial";

export const billingNames: Record<BillingKind, string> = {
  FREE: "Gratuito",
  TRIAL: "Avaliação",
  ONE_TIME: "Compra única",
  PERPETUAL: "Permanente",
  MONTHLY: "Mensal",
  ANNUAL: "Anual",
  USAGE_BASED: "Por uso",
};

export const featureNames: Record<FeatureCode, string> = {
  "platform.explore": "Explorar a plataforma",
  "demo.payment-intelligence": "Demo de inteligência de pagamentos",
  "commerce.catalog-export": "Exportar catálogo de produtos",
};

export const commercialSelectClass =
  "h-9 w-full min-w-0 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50";

export function commercialError(error: unknown, fallback: string) {
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
    return error.message;
  }
  return fallback;
}

export function CommercialQueryState({ pending, error, retry }: {
  pending: boolean;
  error: string | null;
  retry: () => void;
}) {
  if (pending) return <Skeleton aria-label="A carregar" className="h-24 w-full" />;
  if (!error) return null;
  return (
    <Alert variant="destructive">
      <CircleAlert aria-hidden="true" />
      <AlertDescription>
        {error}
        <Button type="button" onClick={retry} variant="outline" size="sm">Tentar novamente</Button>
      </AlertDescription>
    </Alert>
  );
}

export function CommercialPager({ offset, count, onChange }: {
  offset: number;
  count: number;
  onChange: (offset: number) => void;
}) {
  if (offset === 0 && count < commercialPageSize) return null;
  return (
    <nav aria-label="Paginação" className="flex flex-wrap justify-end gap-2">
      <Button type="button" size="sm" variant="outline" disabled={offset === 0}
        onClick={() => onChange(offset - commercialPageSize)}>Anterior</Button>
      <Button type="button" size="sm" variant="outline" disabled={count < commercialPageSize}
        onClick={() => onChange(offset + commercialPageSize)}>Seguinte</Button>
    </nav>
  );
}
