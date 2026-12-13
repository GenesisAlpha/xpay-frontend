import type { Metadata } from "next";
import Link from "next/link";
import { API_DOMAIN } from "@/config/api";
import { CodeBlock } from "../doc-client";
import { DocPage, DocSection, docLink } from "../doc-shell";

export const metadata: Metadata = {
  title: "Checkout hospedado e incorporado | XPay.Expert",
  description: "Crie uma sessão de checkout, use a página hospedada ou integre o iframe e o SDK da XPay.",
  alternates: { canonical: "https://xpay.expert/doc/checkout" },
};

const exampleId = "3cb4c392-f084-4778-97cc-a733921c8c6c";
const createSession = `curl --fail-with-body "${API_DOMAIN}/api/v1/checkout/session" \\
  -H "Authorization: Bearer $XPAY_API_KEY" \\
  -H "Idempotency-Key: merchant-order-0184" \\
  --json '{
    "amount": 2510,
    "currency": "EUR",
    "reference": "ORDER-PT-0184",
    "metadata": {
      "allowedOrigin": "https://merchant.example",
      "description": "Pedido 0184"
    }
  }'`;

const createResponse = `{
  "success": true,
  "data": {
    "sessionId": "${exampleId}",
    "checkoutUrl": "https://checkout.xpay.expert/pay/${exampleId}",
    "storeCode": "demo",
    "reference": "ORDER-PT-0184",
    "expiresAt": "2030-01-01T12:30:00.000Z",
    "paymentMethods": [{ "code": "card", "label": "Cartão", "provider": "stripe_platform" }]
  }
}`;

const iframe = `<iframe
  id="xpay-checkout"
  title="Checkout do pedido"
  src="https://checkout.xpay.expert/embed/${exampleId}?parent_origin=https%3A%2F%2Fmerchant.example"
  allow="payment"
  referrerpolicy="strict-origin-when-cross-origin"
  style="width: 100%; min-height: 720px; border: 0"
></iframe>
<script>
  const checkout = document.querySelector("#xpay-checkout");
  window.addEventListener("message", ({ origin, source, data }) => {
    if (origin !== "https://checkout.xpay.expert") return;
    if (source !== checkout.contentWindow || data?.type !== "XPAY_STATUS") return;
    if (data.status === "SUCCESS") window.location.assign("/orders/0184");
  });
</script>`;

const sdk = `<button id="pay" type="button">Pagar pedido</button>
<script src="https://checkout.xpay.expert/xpay.js"></script>
<script>
  document.querySelector("#pay").addEventListener("click", () => {
    window.XPay.open({
      sessionId: "${exampleId}",
      theme: "light",
      onSuccess() { window.location.assign("/orders/0184"); },
      onClose(reason) { console.info("Checkout fechado", reason); }
    });
  });
</script>`;

export default function CheckoutDocsPage() {
  return (
    <DocPage path="/doc/checkout" title="Checkout hospedado e incorporado" description="O servidor cria a sessão e define o total. Use o URL devolvido pela API para abrir o checkout ou incorpore o mesmo fluxo com o iframe ou o SDK.">
      <DocSection id="criar" title="Crie a sessão no servidor">
        <p><code>POST /api/v1/checkout/session</code> usa a chave da loja. Envie <code>amount</code> na menor unidade da moeda, com mínimo de 50 unidades, e <code>currency</code>, cujo padrão é EUR. <code>reference</code>, <code>customerEmail</code> e <code>metadata</code> são opcionais. Use metadados próprios para exibição pública. Quem tem o link pode consultar a sessão.</p>
        <CodeBlock label="cURL" code={createSession} />
        <CodeBlock label="Resposta HTTP 201" code={createResponse} />
        <p>Uma sessão nova expira após 30 minutos. Com <code>Idempotency-Key</code>, a API pode reutilizar uma sessão pendente ou em processamento da mesma loja e referência durante a validade. Preserve a chave, a referência, o montante, a moeda e o e-mail quando repetir a operação. Uma divergência de montante, moeda ou e-mail devolve <code>409 CHECKOUT_SESSION_CONFLICT</code>.</p>
      </DocSection>

      <DocSection id="incorporar" title="Abra ou incorpore o checkout">
        <p>Para a versão hospedada, redirecione o comprador para <code>data.checkoutUrl</code>. Para a versão incorporada, use a rota <code>/embed/&#123;sessionId&#125;</code> no domínio do checkout. Defina a origem HTTPS completa da sua página em <code>metadata.allowedOrigin</code>. Quando informado, <code>parent_origin</code> deve corresponder a essa origem, incluindo porta quando aplicável.</p>
        <CodeBlock label="Iframe e evento para a interface" code={iframe} />
        <p>O SDK publica <code>window.XPay.open()</code> com <code>sessionId</code>, tema opcional, <code>onSuccess</code> e <code>onClose</code>. O callback de sucesso pode levar o comprador à página que consulta o seu servidor.</p>
        <CodeBlock label="Modal do SDK" code={sdk} />
      </DocSection>

      <DocSection id="confirmar" title="Consulte o estado da sessão">
        <CodeBlock label="Consulta" code={`GET ${API_DOMAIN}/api/v1/checkout/session/{sessionId}`} />
        <p>O campo <code>data.amount</code> da consulta vem em unidades principais, por exemplo <code>25.1</code> para €25,10. Confirme <code>data.status</code>, valor, moeda e referência no servidor antes de entregar o pedido. <code>pending</code> e <code>processing</code> indicam que falta confirmação.</p>
        <p>Para o iframe, os tipos <code>XPAY_STATUS</code> e <code>XPAYMENTS_STATUS</code> transmitem <code>SUCCESS</code>, <code>CANCELLED</code> ou <code>CLOSED</code>. Escolha um dos tipos para evitar tratar a mesma atualização duas vezes e verifique o domínio e a janela remetente. Consulte também o <Link href="/doc/s2s#webhooks" className={docLink}>webhook assinado</Link>.</p>
        <p>O nome, o logótipo, a cor e o tema vêm da loja. Configure o URL de sucesso na loja ou use <code>metadata.returnUrl</code> como alternativa na versão hospedada. Use a lista de métodos devolvida pela sessão para orientar a apresentação.</p>
      </DocSection>

      <DocSection id="links" title="Links de pagamento">
        <p>Quando o ambiente de integração expõe a funcionalidade, <code>GET</code>, <code>POST /api/v1/payment-links</code> e <code>PATCH /api/v1/payment-links/&#123;id&#125;</code> usam JWT para gerir links da loja. Um link dinâmico tem valor fixo, expiração e uma utilização. Um link reutilizável pode ter valor fixo ou intervalo validado pelo servidor.</p>
        <p><code>GET /api/v1/payment-links/&#123;code&#125;</code> devolve o descritor público. <code>POST /api/v1/payment-links/&#123;code&#125;/redeem</code> exige <code>Idempotency-Key</code> e devolve <code>sessionId</code> e <code>expiresAt</code>. Envie <code>amountMinor</code> para links de valor variável. Use o URL público devolvido pela gestão do link para abrir o fluxo pronto.</p>
      </DocSection>
    </DocPage>
  );
}
