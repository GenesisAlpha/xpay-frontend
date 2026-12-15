import { notFound } from "next/navigation";
import { getMarketplace } from "@/lib/marketplace/catalog";
import { MarketplaceHeader, MarketplaceConditions } from "@/components/marketplace/catalog";
import CheckoutRequest from "@/components/marketplace/checkout-request";
export const dynamic="force-dynamic";
export default async function MarketplaceCheckout({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;const {offers,live}=await getMarketplace();const offer=offers.find(x=>x.slug===slug);if(!offer)notFound();
 return <main className="min-h-screen bg-background text-foreground"><div className="mx-auto max-w-4xl px-5 py-8"><MarketplaceHeader/><CheckoutRequest offer={offer} live={live}/><MarketplaceConditions/></div></main>;
}
