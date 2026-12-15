import "server-only";
import { API_BASE_URL } from "@/config/api";
export type Price = {currency:"EUR"|"BRL"|"USDT";amountMinor:number};
export type Offer = {slug:string;kind:"SERVICE"|"LICENSE";label:string;title:string;description:string;prices:Price[];termsVersion:string};
const reference:Offer[]=[
  {
    "slug": "uk",
    "kind": "SERVICE",
    "label": "EUR · Reino Unido",
    "title": "Store Dedicada EURO — UK LTD",
    "description": "Constituição UK LTD, apoio bancário sujeito a aprovação, domínio, VPS, API e configuração técnica.",
    "prices": [
      {
        "currency": "EUR",
        "amountMinor": 50000
      },
      {
        "currency": "USDT",
        "amountMinor": 50000
      },
      {
        "currency": "BRL",
        "amountMinor": 300000
      }
    ],
    "termsVersion": "reference-1"
  },
  {
    "slug": "fr",
    "kind": "SERVICE",
    "label": "EUR · França",
    "title": "Store Dedicada EURO — SAS França",
    "description": "Constituição SAS, apoio bancário e cartão quando aprovado, domínio, VPS, API e configuração técnica.",
    "prices": [
      {
        "currency": "EUR",
        "amountMinor": 85000
      },
      {
        "currency": "USDT",
        "amountMinor": 85000
      },
      {
        "currency": "BRL",
        "amountMinor": 510000
      }
    ],
    "termsVersion": "reference-1"
  },
  {
    "slug": "us",
    "kind": "SERVICE",
    "label": "USD · Estados Unidos",
    "title": "Store Dedicada USD — LLC",
    "description": "Constituição LLC, apoio à configuração bancária, domínio, VPS, API e configuração técnica.",
    "prices": [
      {
        "currency": "EUR",
        "amountMinor": 100000
      },
      {
        "currency": "USDT",
        "amountMinor": 100000
      },
      {
        "currency": "BRL",
        "amountMinor": 600000
      }
    ],
    "termsVersion": "reference-1"
  },
  {
    "slug": "pt-premium",
    "kind": "SERVICE",
    "label": "Portugal · EUR",
    "title": "Estrutura Empresarial — Portugal",
    "description": "Assessoria societária e técnica sujeita a due diligence, formalização e aprovação independente.",
    "prices": [
      {
        "currency": "EUR",
        "amountMinor": 500000
      },
      {
        "currency": "USDT",
        "amountMinor": 500000
      },
      {
        "currency": "BRL",
        "amountMinor": 3000000
      }
    ],
    "termsVersion": "reference-1"
  }
];
function isOffer(x:unknown): x is Offer {
 if(!x||typeof x!=="object") return false;
 const o=x as Offer;
 return typeof o.slug==="string"&&/^[a-z0-9-]{1,60}$/.test(o.slug)&&["SERVICE","LICENSE"].includes(o.kind)&&typeof o.label==="string"&&typeof o.title==="string"&&typeof o.description==="string"&&typeof o.termsVersion==="string"&&Array.isArray(o.prices)&&o.prices.length>0&&o.prices.every(p=>p&&["EUR","BRL","USDT"].includes(p.currency)&&Number.isSafeInteger(p.amountMinor)&&p.amountMinor>0);
}
export async function getMarketplace():Promise<{offers:Offer[];live:boolean}> {
 try{const r=await fetch(API_BASE_URL+"/marketplace/catalog",{cache:"no-store",signal:AbortSignal.timeout(3500)});
 if(r.ok){const data=await r.json();if(data.success&&Array.isArray(data.data)&&data.data.every(isOffer))return {offers:data.data,live:true};}}
 catch{/* Existing API does not yet serve the marketplace. Show reference information, never checkout live. */}
 return {offers:reference,live:false};
}
export function formatOfferPrice(p:Price){return p.currency==="USDT"?Intl.NumberFormat("pt-PT",{maximumFractionDigits:2}).format(p.amountMinor/100)+" USDT":Intl.NumberFormat("pt-PT",{style:"currency",currency:p.currency}).format(p.amountMinor/100);}
