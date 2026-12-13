"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Printer } from "lucide-react";

export function CodeBlock({ code, label = "Exemplo" }: { code: string; label?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy() {
    window.clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(code);
      setState("copied");
    } catch {
      setState("failed");
    }
    timer.current = window.setTimeout(() => setState("idle"), 2300);
  }

  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-[#303930] bg-[#0a100b] print:border-gray-300 print:bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5 print:border-gray-300">
        <span className="font-mono text-xs text-[var(--xpay-champagne)] print:text-black">{label}</span>
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-xs text-[var(--xpay-ivory)] transition hover:border-[var(--xpay-lime)] focus-visible:outline-2 focus-visible:outline-[var(--xpay-lime)] print:hidden"
        >
          {state === "copied" ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
          Copiar
        </button>
      </div>
      <p className="sr-only" role="status">{state === "copied" ? "Exemplo copiado." : state === "failed" ? "Selecione e copie o exemplo manualmente." : ""}</p>
      <pre tabIndex={0} className="overflow-x-auto px-4 py-3 text-xs leading-6 text-[var(--xpay-ivory)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--xpay-lime)] sm:text-[13px] print:whitespace-pre-wrap print:text-black">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-[var(--xpay-ivory)] transition hover:border-[var(--xpay-lime)] focus-visible:outline-2 focus-visible:outline-[var(--xpay-lime)]"
    >
      <Printer className="size-4" aria-hidden="true" />
      Imprimir
    </button>
  );
}
