"use client";
import Link from "next/link";
import PaymentStatus from "./payment-status";
import { useQuery } from "@tanstack/react-query";
import { requestData } from "@/lib/api/client";
type Request={id:string;offerSlug:string;status:string;currency:string;amountMinor:number};
export default function MerchantMarketplace(){const q=useQuery({queryKey:["marketplace-requests"],queryFn:()=>requestData<Request[]>({url:"marketplace/requests"}),retry:false});return <div className="space-y-6"><h1 className="text-2xl font-semibold">XPAY Marketplace</h1><p className="text-muted-foreground">Serviços especializados e licenças.</p><Link href="/services" className="inline-flex rounded-md bg-primary px-4 py-3 text-primary-foreground">Explorar catálogo</Link><h2 className="text-lg font-semibold">Os meus pedidos</h2>{q.isLoading?<p>A carregar...</p>:q.isError?<p className="text-muted-foreground">Registo online em preparação.</p>:q.data?.length?q.data.map(r=><div key={r.id} className="rounded-xl border border-border p-4"><strong>{r.offerSlug}</strong><p className="text-sm text-muted-foreground">{r.status} · {r.amountMinor/100} {r.currency}</p><p className="break-all text-xs">{r.id}</p><PaymentStatus id={r.id}/></div>):<p>Sem pedidos.</p>}</div>}
