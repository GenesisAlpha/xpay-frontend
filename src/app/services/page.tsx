import type { Metadata } from "next";
import Link from "next/link";
import { getMarketplace } from "@/lib/marketplace/catalog";
import { MarketplaceCards, MarketplaceHeader, MarketplaceConditions } from "@/components/marketplace/catalog";
export const metadata:Metadata={title:"Marketplace | XPay Expert",description:"Serviços empresariais e licenças de acesso XPAY.",alternates:{canonical:"/services"}};
export const dynamic="force-dynamic";
export default async function ServicesPage(){
 const {offers,live}=await getMarketplace();
 const services=offers.filter(x=>x.kind==="SERVICE"),licenses=offers.filter(x=>x.kind==="LICENSE");
 return <main className="min-h-screen bg-background text-foreground"><div className="mx-auto max-w-7xl px-5 py-8 sm:px-8"><MarketplaceHeader/>
 <section className="py-14 sm:py-20"><p className="text-xs font-semibold uppercase tracking-[.22em] text-primary">XPAY Marketplace</p><h1 className="mt-4 max-w-4xl text-4xl font-semibold tracking-tight sm:text-6xl">Serviços e licenças para evoluir o seu negócio.</h1><p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground">Escolha a estrutura empresarial e técnica ou as permissões comerciais de que necessita. Contratação com condições verificadas e acompanhamento XPAY.</p></section>
 <section><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2 className="text-2xl font-semibold">Serviços especializados</h2><Link className="text-sm text-primary underline" href="/services/dedicated">Ver estruturas dedicadas</Link></div>{services.length?<MarketplaceCards offers={services} live={live}/>:<p className="text-muted-foreground">Sem serviços publicados neste momento.</p>}</section>
 <section className="mt-12"><h2 className="mb-4 text-2xl font-semibold">Licenças XPAY</h2><p className="mb-5 max-w-3xl text-sm text-muted-foreground">Permissões por rota, meio de pagamento e moeda, de acordo com elegibilidade e condições contratuais.</p>{licenses.length?<MarketplaceCards offers={licenses} live={live}/>:<div className="rounded-2xl border border-border p-6 text-muted-foreground">Catálogo de licenças em preparação. Nenhuma licença está disponível para compra nesta fase.</div>}</section><MarketplaceConditions/>
 </div></main>;
}
