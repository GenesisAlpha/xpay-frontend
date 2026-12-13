import type { Metadata } from "next";
import Link from "next/link";
import { API_DOMAIN } from "@/config/api";
import { CodeBlock } from "./doc-client";
import { DocGuide, DocPage, DocSection, docLink } from "./doc-shell";

export const metadata: Metadata = {
  title: "Documentação da API | XPay.Expert",
  description: "Guias de integração para Checkout, API server-to-server, relay Stripe e XpIA.",
  alternates: { canonical: "https://xpay.expert/doc" },
};

export default function DocsPage() {
  return (
    <DocPage
      path="/doc"
      title="Integre pagamentos com a XPay.Expert"
      description="Crie uma sessão de checkout a partir do seu servidor, processe uma operação pela API S2S ou integre o relay de PaymentIntents para Stripe Elements."
    >
      <DocSection title="Escolha a integração">
        <div className="grid gap-3 sm:grid-cols-2">
          <DocGuide href="/doc/checkout" title="Checkout hospedado ou incorporado">
            Crie a sessão no servidor e apresente o checkout numa página ou num iframe.
          </DocGuide>
          <DocGuide href="/doc/s2s" title="API server-to-server">
            Envie a cobrança, acompanhe a transação e valide as notificações da XPay.
          </DocGuide>
          <DocGuide href="/doc/stripe" title="Relay de PaymentIntents">
            Crie o PaymentIntent pela XPay e confirme-o com Stripe.js no browser.
          </DocGuide>
          <DocGuide href="/doc/ai" title="XpIA e assistentes de integração">
            Consulte a disponibilidade do chat XpIA e use os exemplos para orientar um agente.
          </DocGuide>
        </div>
      </DocSection>

      <DocSection title="Chaves e valores">
        <p>Emita uma chave para a sua loja e guarde o valor completo num gestor de segredos. As rotas de pagamento e criação de checkout aceitam <code>Authorization: Bearer</code> ou <code>X-API-Key</code>. Use JWT nas rotas autenticadas de gestão do comerciante, como <code>/api/v1/api-keys</code> e <code>/api/v1/payment-links</code>.</p>
        <p>Envie montantes de criação como inteiros na menor unidade da moeda. Em EUR e BRL, <code>2590</code> representa 25,90. Para moedas tratadas com zero casas decimais, como JPY, <code>2590</code> representa 2590. A moeda e o método dependem da configuração da loja e da conta do provedor.</p>
        <CodeBlock code={`GET ${API_DOMAIN}/api/health`} label="Estado da API" />
      </DocSection>

      <DocSection title="Confirme antes de entregar o pedido">
        <p>Confirme no servidor o valor, a moeda e a referência da operação associada ao pedido. O evento do iframe orienta a interface. Para confirmar o pagamento, consulte o estado da sessão de checkout ou valide a notificação assinada. Na integração S2S, também pode consultar a transação pela API.</p>
        <Link href="/doc/s2s#webhooks" className={docLink}>Ver formato e assinatura do webhook</Link>
      </DocSection>
    </DocPage>
  );
}
