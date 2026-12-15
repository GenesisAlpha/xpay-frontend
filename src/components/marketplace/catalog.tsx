import Link from "next/link";
import { ArrowUpRight, Building2, ShieldCheck, Ticket, Send } from "lucide-react";
import { CONTACTS } from "@/config/contacts";
import { formatOfferPrice, type Offer } from "@/lib/marketplace/catalog";
export function MarketplaceCards({offers,live}:{offers:Offer[];live:boolean}){
 return <div className="grid gap-5 md:grid-cols-2">{offers.map(o=>{const Icon=o.kind==="SERVICE"?Building2:Ticket;return <article key={o.slug} className="flex flex-col rounded-3xl border border-border bg-card p-6 sm:p-8">
 <div className="flex items-center gap-3 text-primary"><Icon className="size-5"/><span className="text-xs font-semibold uppercase tracking-widest">{o.label}</span></div>
 <h3 className="mt-4 text-2xl font-semibold tracking-tight">{o.title}</h3><p className="mt-3 flex-1 text-sm leading-7 text-muted-foreground">{o.description}</p>
 <div className="mt-6 flex flex-wrap gap-2">{o.prices.map(p=><span key={p.currency} className="rounded-lg border border-border px-3 py-2 font-mono text-sm">{formatOfferPrice(p)}</span>)}</div>
 <p className="mt-2 text-xs text-muted-foreground">{live?"Valores de referência sujeitos a validação do pedido.":"Preços de referência. Contratação em validação."}</p>
 <Link href={"/services/checkout/"+o.slug} className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground">Solicitar contratação <ArrowUpRight className="size-4"/></Link>
 </article>})}</div>;
}
export function MarketplaceHeader(){return <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6"><Link href="/" className="text-xl font-bold tracking-tight">XPAY<span className="text-primary">.EXPERT</span></Link><nav className="flex flex-wrap items-center gap-4 text-sm"><Link href="/services">Marketplace</Link><Link href="/services/dedicated">Serviços dedicados</Link><a href={CONTACTS.telegram.supportUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-2"><Send className="size-4"/> Telegram</a></nav></header>}
export function MarketplaceConditions(){return <div className="mt-10 flex gap-3 rounded-2xl border border-border bg-card p-5 text-sm leading-6 text-muted-foreground"><ShieldCheck className="mt-1 size-5 shrink-0 text-primary"/><p>Constituição, transferência societária, abertura de contas, adquirência e meios de pagamento dependem de documentação, beneficiário efetivo, elegibilidade e aprovação das entidades competentes. A contratação de um serviço não garante acesso a um provider, rota ou prazo de liquidação. Nenhum pagamento deve ser efetuado antes da confirmação das condições e do beneficiário pela XPAY.</p></div>}
