"use client";
import { useEffect,useRef,useState } from "react";
import Link from "next/link";
import PaymentStatus from "./payment-status";
import { CONTACTS } from "@/config/contacts";
import { useAuth } from "@/stores/auth";
import { requestData } from "@/lib/api/client";
type Offer={slug:string;title:string;description:string;kind:string;prices:{currency:string;amountMinor:number}[]};
function fmt(p:Offer["prices"][number]){return p.currency==="USDT"?Intl.NumberFormat("pt-PT").format(p.amountMinor/100)+" USDT":Intl.NumberFormat("pt-PT",{style:"currency",currency:p.currency}).format(p.amountMinor/100);}
export default function CheckoutRequest({offer,live}:{offer:Offer;live:boolean}){
 const hydrate=useAuth(s=>s.hydrate),ready=useAuth(s=>s.sessionChecked),authenticated=useAuth(s=>s.authenticated);
 const [currency,setCurrency]=useState(offer.prices[0]?.currency??"EUR"),[pending,setPending]=useState(false),[error,setError]=useState(""),[id,setId]=useState("");
 const key=useRef<string|null>(null);
 useEffect(()=>{hydrate();},[hydrate]);
 const price=offer.prices.find(p=>p.currency===currency);
 async function submit(){if(!live||!authenticated||!ready||pending||!price)return;setPending(true);setError("");try{key.current??=crypto.randomUUID();const result=await requestData<{id:string}>({url:"marketplace/requests",method:"POST",data:{offerSlug:offer.slug,currency,idempotencyKey:key.current}});setId(result.id);}catch{setError("Não foi possível registar o pedido. Tente novamente ou contacte a equipa.");}finally{setPending(false);}}
 return <section className="py-10"><p className="text-xs font-semibold uppercase tracking-widest text-primary">XPAY · Contratação</p><h1 className="mt-3 text-3xl font-semibold sm:text-4xl">{offer.title}</h1><p className="mt-4 text-muted-foreground">{offer.description}</p><div className="mt-8 rounded-3xl border border-border bg-card p-6">
 <h2 className="text-lg font-semibold">Resumo do pedido</h2><label className="mt-5 block text-sm" htmlFor="marketplace-currency">Moeda pretendida</label><select id="marketplace-currency" value={currency} disabled={pending||!!id} onChange={e=>{setCurrency(e.target.value);key.current=null;}} className="mt-2 w-full rounded-md border border-border bg-background p-3">{offer.prices.map(p=><option value={p.currency} key={p.currency}>{p.currency}</option>)}</select>
 {price&&<p className="mt-5 text-3xl font-semibold">{fmt(price)}</p>}<p className="mt-2 text-sm text-muted-foreground">Preço de referência. Disponibilidade, condições finais e instruções de pagamento serão confirmadas após análise. Este passo não efetua uma cobrança.</p>
 {id?<div role="status" className="mt-5 rounded-xl border border-primary/30 p-4"><strong>Pedido registado</strong><p className="mt-2 break-all text-sm">Referência: {id}</p><p className="text-sm text-muted-foreground">Aguardando análise comercial. Ainda não existe pagamento confirmado.</p><PaymentStatus id={id}/></div>:live&&ready&&authenticated?<button type="button" onClick={submit} disabled={pending||!price} className="mt-6 w-full rounded-md bg-primary px-4 py-3 font-medium text-primary-foreground disabled:opacity-50">{pending?"A registar...":"Registar pedido de contratação"}</button>:live&&ready?<Link href="/?auth=login" className="mt-6 block rounded-md bg-primary px-4 py-3 text-center font-medium text-primary-foreground">Entrar na conta XPAY</Link>:<p className="mt-5 text-sm text-muted-foreground">{live?"A validar sessão...":"O registo online está em preparação. Fale com a equipa para solicitar condições."}</p>}
 {error&&<p role="alert" className="mt-3 text-sm text-red-500">{error}</p>}<a href={CONTACTS.telegram.supportUrl} target="_blank" rel="noopener noreferrer" className="mt-4 block rounded-md border border-border px-4 py-3 text-center text-sm font-medium">Falar com a equipa no Telegram</a><Link href="/services" className="mt-4 block text-center text-sm text-primary">Voltar ao marketplace</Link>
 </div></section>;
}
