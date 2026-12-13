"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type ReactElement } from "react";
import Link from "next/link";
import { ArrowUpRight, Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { API_BASE_URL } from "@/config/api";
import { CONTACTS } from "@/config/contacts";
import { useLocale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const guideTopics = {
  onboarding: {
    en: ["Getting started", "Set up a test Store and use a test API key to validate checkout and webhook delivery before requesting live access."],
    pt: ["Primeiros passos", "Configure uma Store de teste e use uma API key de teste para validar o checkout e a entrega de webhooks antes de solicitar acesso à operação real."],
    href: "/doc",
  },
  integration: {
    en: ["API integration", "Use a Store-scoped key on your server. Verify webhook signatures and use idempotency keys on payment requests."],
    pt: ["Integração por API", "Use uma chave vinculada à Store no seu servidor. Verifique a assinatura dos webhooks e use chaves de idempotência nas solicitações de pagamento."],
    href: "/doc",
  },
  payments: {
    en: ["Checkout and payments", "Check the transaction in your dashboard or through the merchant webhook. A checkout redirect alone cannot confirm payment."],
    pt: ["Checkout e pagamentos", "Verifique a transação no painel ou no webhook do merchant. O redirecionamento do checkout, por si só, não confirma o pagamento."],
    href: "/doc/checkout",
  },
  operations: {
    en: ["Operations and settlements", "Check the transaction, settlement and wallet records separately. If they disagree, raise the issue with support through a secure channel."],
    pt: ["Operações e liquidações", "Confira separadamente os registros de transação, liquidação e carteira. Em caso de divergência, contate o suporte por um canal seguro."],
    href: CONTACTS.email.url,
  },
} as const;

export type XpIATopic = keyof typeof guideTopics;

type Message = {
  role: "user" | "assistant";
  content: string;
};

const MAX_MESSAGE_LENGTH = 4000;
const MAX_HISTORY_CHARACTERS = 16000;
const MAX_HISTORY_MESSAGES = 20;

function recentConversation(messages: Message[]) {
  const recent: Message[] = [];
  let remaining = MAX_HISTORY_CHARACTERS;

  for (const message of messages.slice(-MAX_HISTORY_MESSAGES).reverse()) {
    if (message.content.length > MAX_MESSAGE_LENGTH || message.content.length > remaining) break;
    recent.unshift(message);
    remaining -= message.content.length;
  }

  return recent;
}

export function XpIAChat({ trigger, topic = "onboarding" }: { trigger: ReactElement; topic?: XpIATopic }) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto">
        {open && <XpIAPanel topic={topic} />}
      </DialogContent>
    </Dialog>
  );
}

function XpIAPanel({ topic }: { topic: XpIATopic }) {
  const locale = useLocale();
  const language = locale === "pt-BR" ? "pt" : "en";
  const pt = language === "pt";
  const inputId = useId();
  const [availability, setAvailability] = useState<"checking" | "guide" | "chat">("checking");
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const requestedChat = useRef<AbortController | null>(null);
  const transcript = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const request = new AbortController();
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(5000)]);

    async function checkStatus() {
      try {
        const response = await fetch(`${API_BASE_URL}/ai/status`, { cache: "no-store", signal });
        const status = response.ok ? await response.json() : null;
        if (!request.signal.aborted) {
          setAvailability(status?.data?.available === true ? "chat" : "guide");
        }
      } catch {
        if (!request.signal.aborted) setAvailability("guide");
      }
    }

    void checkStatus();
    return () => {
      request.abort();
      requestedChat.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (transcript.current) transcript.current.scrollTop = transcript.current.scrollHeight;
  }, [messages, loading]);

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = input.trim();
    if (availability !== "chat" || !content || requestedChat.current) return;

    const request = new AbortController();
    requestedChat.current = request;
    setLoading(true);
    setNotice("");

    const conversation: Message[] = [...messages, { role: "user", content }];
    setMessages(conversation);
    setInput("");

    try {
      const response = await fetch(`${API_BASE_URL}/ai/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: recentConversation(conversation), locale }),
        signal: AbortSignal.any([request.signal, AbortSignal.timeout(60_000)]),
      });

      if (response.status === 429) {
        setMessages(messages);
        setInput(content);
        setNotice(pt ? "Limite de mensagens atingido. Tente novamente em instantes." : "Message limit reached. Try again shortly.");
        return;
      }
      if (!response.ok) throw new Error("Chat request failed");

      const payload = await response.json();
      const answer = payload?.data?.response;
      if (typeof answer !== "string" || !answer.trim()) throw new Error("Missing answer");
      setMessages([...conversation, { role: "assistant", content: answer }]);
    } catch {
      if (!request.signal.aborted) setAvailability("guide");
    } finally {
      requestedChat.current = null;
      if (!request.signal.aborted) setLoading(false);
    }
  }

  const orderedTopics = [topic, ...(Object.keys(guideTopics) as XpIATopic[]).filter((item) => item !== topic)];

  return (
    <>
      <DialogHeader>
        <DialogTitle>XpIA</DialogTitle>
        <DialogDescription role="status">
          {availability === "chat"
            ? (pt ? "Chat generativo" : "Generative chat")
            : availability === "checking"
              ? (pt ? "Guia contextual · verificando disponibilidade do chat" : "Contextual guide · checking chat availability")
              : (pt ? "Guia contextual · chat generativo indisponível" : "Contextual guide · generative chat unavailable")}
        </DialogDescription>
      </DialogHeader>

      {availability === "chat" ? (
        <>
          <div ref={transcript} role="log" aria-label={pt ? "Conversa" : "Conversation"} className="max-h-64 space-y-3 overflow-y-auto">
            {messages.map((message, index) => (
              <p key={index} className={cn("rounded-lg bg-muted px-3 py-2 text-sm whitespace-pre-wrap wrap-anywhere", message.role === "user" && "ml-6 bg-primary/15")}>
                <span className="sr-only">{message.role === "assistant" ? "XpIA" : pt ? "Você" : "You"} </span>
                {message.content}
              </p>
            ))}
            {loading && <p className="text-sm text-muted-foreground">{pt ? "Aguardando resposta…" : "Waiting for a response…"}</p>}
          </div>
          <form onSubmit={sendMessage} className="space-y-2">
            <label htmlFor={inputId} className="text-sm font-medium">{pt ? "Sua pergunta" : "Your question"}</label>
            <div className="flex gap-2">
              <Input id={inputId} value={input} onChange={(event) => setInput(event.target.value)} maxLength={MAX_MESSAGE_LENGTH} aria-describedby={`${inputId}-privacy`} />
              <Button type="submit" size="icon" disabled={!input.trim() || loading} aria-label={pt ? "Enviar" : "Send"}>
                <Send className="size-4" />
              </Button>
            </div>
            <p id={`${inputId}-privacy`} className="text-xs text-muted-foreground">
              {pt
                ? "As mensagens são enviadas ao OpenRouter. Use exemplos e remova credenciais, dados pessoais e dados de pagamentos."
                : "Messages go to OpenRouter. Use examples and remove credentials, personal data and payment information."}
            </p>
            {notice && <p role="status" className="text-sm text-muted-foreground">{notice}</p>}
          </form>
        </>
      ) : (
        <ul className="space-y-2">
          {orderedTopics.map((item) => {
            const guide = guideTopics[item];
            const [title, text] = guide[language];
            const isSupport = item === "operations";

            return (
              <li key={item} className="space-y-1 rounded-lg border p-3">
                <h3 className="text-sm font-medium">{title}</h3>
                <p className="text-sm text-muted-foreground">{text}</p>
                <Link href={guide.href} className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                  {isSupport ? (pt ? "Contatar suporte" : "Contact support") : (pt ? "Ver documentação" : "View documentation")}
                  <ArrowUpRight aria-hidden="true" className="size-3" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
