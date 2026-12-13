import type { Metadata } from "next";
import Link from "next/link";
import { DocPage, DocSection, docLink } from "../doc-shell";

export const metadata: Metadata = {
  title: "Integração PIX | XPay.Expert",
  description: "Verifique a disponibilidade de PIX no checkout da loja e confirme o pagamento pelo backend.",
  alternates: { canonical: "https://xpay.expert/doc/pix" },
};

export default function PixDocsPage() {
  return (
    <DocPage path="/doc/pix" title="PIX no checkout" description="A disponibilidade de PIX depende da configuração da loja e da conta do provedor. Valide o fluxo completo num ambiente de teste antes de o oferecer ao comprador.">
      <DocSection title="Integre pela sessão de checkout">
        <p>Crie a sessão no seu servidor com a moeda acordada para a loja. Em BRL, envie <code>500</code> para representar R$ 5,00. Redirecione o comprador para <code>checkoutUrl</code> ou use a versão incorporada.</p>
        <p>O checkout apresenta PIX se a API devolver <code>pix</code> entre os métodos utilizáveis e o fluxo da loja estiver configurado. O checkout solicita o CPF ao selecionar PIX. As instruções apresentadas pelo provedor dependem da conta e do estado da operação.</p>
        <Link href="/doc/checkout" className={docLink}>Ver a criação de uma sessão</Link>
      </DocSection>

      <DocSection title="Confirme o pedido pelo servidor">
        <p>Associe a referência XPay ao pedido. Para entregar, confirme o estado final, o montante e a moeda através da consulta da sessão ou de um webhook válido. A exibição do QR e o retorno ao seu site são etapas da interface.</p>
        <Link href="/doc/s2s#webhooks" className={docLink}>Ver a assinatura do webhook</Link>
      </DocSection>

      <DocSection title="Estado do contrato S2S">
        <p>A API S2S documentada devolve ações de referência Multibanco, confirmação em aplicativo bancário ou redirecionamento. O contrato de emissão PIX com QR ou código copia e cola ainda requer uma integração de provedor homologada.</p>
        <Link href="/doc/s2s#cobrar" className={docLink}>Ver as ações da API S2S</Link>
      </DocSection>
    </DocPage>
  );
}
