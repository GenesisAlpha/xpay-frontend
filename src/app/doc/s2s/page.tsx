import type { Metadata } from "next";
import Link from "next/link";
import { API_DOMAIN } from "@/config/api";
import { CodeBlock } from "../doc-client";
import { DocPage, DocSection, docLink } from "../doc-shell";

export const metadata: Metadata = {
  title: "API server-to-server | XPay.Expert",
  description: "Chaves da loja, cobrança S2S, valores, consulta de transações e webhooks assinados.",
  alternates: { canonical: "https://xpay.expert/doc/s2s" },
};

const charge = `curl --fail-with-body "${API_DOMAIN}/api/v1/payments/charge" \\
  -H "Authorization: Bearer $XPAY_API_KEY" \\
  -H "Idempotency-Key: store-demo-order-0184" \\
  --json '{
    "amount": 2510,
    "currency": "EUR",
    "reference": "STORE-DEMO-ORDER-0184",
    "payment_method_types": ["multibanco"],
    "customer": { "name": "Cliente de teste" }
  }'`;

const merchantEvent = `{
  "event": "payment_intent.succeeded",
  "transaction_id": "3cb4c392-f084-4778-97cc-a733921c8c6c",
  "reference": "pi_example",
  "merchant_reference": "STORE-DEMO-ORDER-0184",
  "amount": 2510,
  "currency": "EUR",
  "status": "succeeded",
  "method": "multibanco",
  "timestamp": "2030-01-01T12:00:00.000Z"
}`;

const verifySignature = `import { createHmac, timingSafeEqual } from "node:crypto";

export function verifyXPayWebhook(rawBody, header, secret) {
  if (typeof header !== "string" || !/^[0-9a-f]{64}$/i.test(header)) {
    return false;
  }
  const expected = createHmac("sha256", secret).update(rawBody).digest();
  return timingSafeEqual(expected, Buffer.from(header, "hex"));
}`;

export default function S2SDocsPage() {
  return (
    <DocPage path="/doc/s2s" title="API server-to-server" description="Envie a cobrança a partir do servidor da sua loja e acompanhe o resultado através da consulta da transação ou do webhook assinado.">
      <DocSection id="chaves" title="Autenticação da loja">
        <p><code>POST /api/v1/api-keys</code> recebe um JWT do comerciante e os campos <code>storeId</code>, <code>name</code> e <code>environment</code> (<code>test</code> ou <code>live</code>). A API devolve <code>data.fullKey</code> na criação. Guarde-o nesse momento. Se perder a chave, use <code>POST /api/v1/api-keys/&#123;id&#125;/rotate</code> para gerar uma nova.</p>
        <p>Na cobrança e na consulta da transação, envie a chave em <code>Authorization: Bearer</code> ou <code>X-API-Key</code>. A chave pertence a uma loja. Para o fluxo S2S nativo, a chave de teste ou produção deve corresponder ao ambiente do gateway da loja.</p>
      </DocSection>

      <DocSection id="cobrar" title="Crie uma cobrança">
        <p><code>POST /api/v1/payments/charge</code> recebe <code>amount</code> inteiro positivo na menor unidade da moeda, <code>currency</code> com três letras e o método em <code>payment_method_types[0]</code>. O provedor e a configuração da loja determinam as moedas e os métodos utilizáveis. Para MB WAY e Bizum, forneça <code>customer.phone</code> num formato aceito para o país do método.</p>
        <CodeBlock code={charge} label="cURL · exemplo de Multibanco" />
        <p>Use uma referência única para cada operação e preserve-a nas retentativas com os mesmos dados. A API prefere <code>metadata.order_id</code>, depois <code>metadata.reference</code> e depois <code>reference</code>. O cabeçalho <code>Idempotency-Key</code> gera uma referência estável se o pedido omitir esses campos. Perante <code>PAYMENT_RECONCILIATION_REQUIRED</code>, concilie a operação existente antes de iniciar outra.</p>
        <p>Em caso de sucesso HTTP, a resposta contém <code>transactionId</code>, <code>reference</code>, <code>providerId</code>, <code>status</code>, <code>method</code> e <code>action</code> na raiz. Conforme o método e a resposta do provedor, <code>action</code> pode trazer <code>multibanco_reference</code> (<code>entidade</code>, <code>referencia</code>, <code>montante</code>), <code>bank_app</code>, <code>redirect</code> ou <code>null</code>.</p>
      </DocSection>

      <DocSection id="consultar" title="Consulte a transação">
        <CodeBlock
          code={`curl --fail-with-body "${API_DOMAIN}/api/v1/payments/transactions/$TRANSACTION_ID" \\
  -H "Authorization: Bearer $XPAY_API_KEY"`}
          label="cURL"
        />
        <p>Use o <code>transactionId</code> da XPay. A consulta devolve o estado interno de uma cobrança S2S da mesma loja e ambiente. <code>data.amount</code> vem em unidades principais. Ao conciliar, compare-o com o valor esperado e verifique também a moeda e a referência.</p>
      </DocSection>

      <DocSection id="webhooks" title="Valide webhooks da XPay">
        <p>Configure um destinatário ativo por loja e associe um segredo de assinatura. O cabeçalho <code>x-xpay-signature</code> contém o HMAC-SHA256 hexadecimal calculado sobre o corpo JSON exato, com o segredo da loja. Valide a assinatura antes de processar o JSON e responda com <code>2xx</code> depois de gravar o evento de forma durável. O backend pode repetir entregas após falhas transitórias.</p>
        <CodeBlock code={merchantEvent} label="Exemplo de evento" />
        <CodeBlock code={verifySignature} label="Node.js · leia o corpo como bytes originais" />
        <p>Deduplicate por transação e tipo de evento, confira <code>status</code>, valor e moeda, e use <code>merchant_reference</code> para associar o evento ao pedido. Aqui, <code>amount</code> está na menor unidade da moeda e <code>reference</code> pode identificar a operação no provedor. O webhook da XPay e o webhook direto do Stripe usam formatos de assinatura diferentes.</p>
        <Link className={docLink} href="/doc/checkout#confirmar">Confirmação de sessões de checkout</Link>
      </DocSection>
    </DocPage>
  );
}
