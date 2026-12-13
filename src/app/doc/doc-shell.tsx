import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { XPayLogo } from "@/components/brand/XPayLogo";
import { PrintButton } from "./doc-client";

const guides = [
  { href: "/doc", label: "Visão geral" },
  { href: "/doc/checkout", label: "Checkout" },
  { href: "/doc/s2s", label: "API S2S" },
  { href: "/doc/pix", label: "PIX" },
  { href: "/doc/stripe", label: "Stripe" },
  { href: "/doc/ai", label: "XpIA" },
];

export const docLink = "text-[var(--xpay-lime)] underline underline-offset-4 decoration-[var(--xpay-lime)]/40 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--xpay-lime)]";

export function DocPage({
  path,
  title,
  description,
  children,
}: {
  path: string;
  title: string;
  description: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[var(--xpay-obsidian)] text-[var(--xpay-ivory)] print:bg-white print:text-black">
      <div className="h-0.5 bg-[image:var(--xpay-metal)] print:hidden" />
      <header className="border-b border-white/10 bg-[var(--xpay-carbon)] print:hidden">
        <div className="mx-auto flex max-w-[1160px] flex-col gap-3 px-5 py-3 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link href="/" aria-label="XPay.Expert" className="rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--xpay-lime)]">
              <XPayLogo theme="dark" size="sm" animated={false} />
            </Link>
            <PrintButton />
          </div>
          <nav aria-label="Guias de integração" className="flex flex-wrap gap-1">
            {guides.map((guide) => (
              <Link
                key={guide.href}
                href={guide.href}
                aria-current={guide.href === path ? "page" : undefined}
                className="rounded-md px-2.5 py-2 text-sm font-medium text-[var(--xpay-platinum)] transition hover:bg-white/5 hover:text-[var(--xpay-ivory)] focus-visible:outline-2 focus-visible:outline-[var(--xpay-lime)] aria-[current=page]:bg-[var(--xpay-lime)]/10 aria-[current=page]:text-[var(--xpay-lime)]"
              >
                {guide.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-[1160px] px-5 pb-16 pt-8 sm:px-8 sm:pt-12">
        <div className="rounded-[24px] border border-[#3d4029] bg-[radial-gradient(ellipse_at_top_right,#272a13,transparent_65%),linear-gradient(135deg,#131a14,#0e130f)] p-5 sm:p-9 print:border-gray-300 print:bg-none">
          <p className="mb-3 font-mono text-xs uppercase tracking-[.14em] text-[var(--xpay-champagne)] print:text-black">Documentação de integração</p>
          <h1 className="max-w-4xl text-pretty text-3xl font-semibold leading-[1.02] tracking-[-.045em] sm:text-[3.3rem]">{title}</h1>
          <div className="mt-4 max-w-3xl text-pretty text-sm leading-7 text-[var(--xpay-platinum)] sm:text-base print:text-black">{description}</div>
        </div>
        <div className="mt-8 grid gap-7">{children}</div>
      </main>
    </div>
  );
}

export function DocSection({ title, id, children }: { title: string; id?: string; children: ReactNode }) {
  return (
    <section id={id} className="min-w-0 scroll-mt-5 rounded-[20px] border border-white/10 bg-[var(--xpay-carbon)] p-5 sm:p-7 print:break-inside-avoid print:border-gray-300 print:bg-white">
      <h2 className="mb-3 text-xl font-semibold tracking-tight sm:text-2xl">{title}</h2>
      <div className="grid min-w-0 gap-3 text-sm leading-7 text-[var(--xpay-platinum)] [&_code]:break-words [&_strong]:text-[var(--xpay-ivory)] print:text-black print:[&_strong]:text-black">
        {children}
      </div>
    </section>
  );
}

export function DocGuide({ href, title, children }: { href: string; title: string; children: ReactNode }) {
  return (
    <Link href={href} className="group rounded-xl border border-white/10 bg-white/[.025] p-4 transition hover:border-[var(--xpay-lime)]/55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--xpay-lime)]">
      <span className="flex items-center justify-between gap-2 font-medium text-[var(--xpay-ivory)] print:text-black">
        {title}
        <ArrowUpRight className="size-4 shrink-0 text-[var(--xpay-lime)]" aria-hidden="true" />
      </span>
      <span className="mt-1 block text-sm leading-6">{children}</span>
    </Link>
  );
}
