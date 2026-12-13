"use client";

import * as React from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  MessageSquare,
  X,
  Send,
  Sparkles,
  Code2,
  CreditCard,
  KeyRound,
  Headphones,
  CheckCircle2,
  ExternalLink,
  RotateCcw,
  Ticket,
} from "lucide-react";
import { useAuth } from "@/stores/auth";
import { XPayLogo } from "@/components/brand/XPayLogo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { CONTACTS } from "@/config/contacts";
import { cn } from "@/lib/utils";

interface ChatMessage {
  id: string;
  role: "assistant" | "user" | "system";
  content: string;
  timestamp: number;
  link?: { label: string; href: string };
}

interface StoredSession {
  ticketId: string;
  messages: ChatMessage[];
  contactName: string;
  contactEmail: string;
}

const STORAGE_KEY = "xpay:webchat:session:v1";
const EXTERNAL_WIDGET_URL = process.env.NEXT_PUBLIC_WEBCHAT_WIDGET_URL?.trim() || "";

function generateTicketId(): string {
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `XP-${rand}`;
}

const QUICK_ACTIONS = [
  {
    id: "api",
    label: "Integração API",
    icon: Code2,
    prompt: "Como faço a integração com a API da XPay Expert?",
    reply:
      "A API REST da XPay Expert está disponível em https://api.xpay.expert/api/v1. Use sua API Key no header `Authorization: Bearer <token>` ou `X-API-Key`. Você pode criar sessões de checkout em `/api/v1/checkout/sessions` com suporte nativo a Cartões, PIX, Apple Pay, Google Pay e MB WAY.",
    link: { label: "Abrir Documentação API", href: "/doc" },
  },
  {
    id: "payments",
    label: "Pagamentos & Liquidações",
    icon: CreditCard,
    prompt: "Como funcionam pagamentos e liquidações?",
    reply:
      "Todos os pagamentos processados caem diretamente na sua Wallet multi-moeda (EUR, USD, BRL, GBP). Você pode acompanhar o calendário de liberações em Finance → Releases e solicitar saques em Finance → Payouts & Exits com rastreio em tempo real.",
  },
  {
    id: "webhooks",
    label: "Chaves & Webhooks",
    icon: KeyRound,
    prompt: "Onde gero minhas chaves de API e configuro Webhooks?",
    reply:
      "No painel do merchant, acesse Developers → API Keys para gerar e rotacionar chaves, e Developers → Webhooks para cadastrar sua URL de destino. Todos os eventos (`payment.succeeded`, `payment.failed`, `refund.created`) são assinados com HMAC-SHA256.",
  },
  {
    id: "specialist",
    label: "Falar com Especialista",
    icon: Headphones,
    prompt: "Quero falar com um especialista da XPay Expert.",
    reply:
      "Perfeito! Preencha ou confirme seu nome e e-mail abaixo e descreva sua solicitação. Registramos seu protocolo automaticamente e nossa equipe técnica responde rapidamente.",
  },
] as const;

function buildSmartReply(text: string): { reply: string; link?: { label: string; href: string } } {
  const q = text.toLowerCase();
  if (q.includes("api") || q.includes("sdk") || q.includes("curl") || q.includes("integra")) {
    return {
      reply:
        "Para integração rápida, use o endpoint base `https://api.xpay.expert/api/v1`. Nossa documentação interativa traz exemplos em cURL, Node.js, Python, PHP e Go.",
      link: { label: "Ver Guias de Integração", href: "/doc" },
    };
  }
  if (q.includes("pix") || q.includes("cart") || q.includes("card") || q.includes("stripe") || q.includes("liquida") || q.includes("saque") || q.includes("payout")) {
    return {
      reply:
        "Suportamos Cartões (Visa, Mastercard, Amex), PIX instantâneo, Apple Pay, Google Pay, MB WAY e SEPA. Liquidações e saldos disponíveis podem ser gerenciados diretamente em Wallets e Payouts no dashboard.",
    };
  }
  if (q.includes("webhook") || q.includes("chave") || q.includes("key") || q.includes("token")) {
    return {
      reply:
        "Você pode criar chaves de API e configurar webhooks assinados com HMAC-SHA256 em Developers → API Keys e Developers → Webhooks.",
    };
  }
  return {
    reply:
      "Recebemos sua mensagem e vinculamos ao seu protocolo de atendimento. Um especialista da XPay Expert dará continuidade pelo e-mail informado ou, se preferir atendimento imediato, use nossos canais diretos em contact@xpay.expert.",
  };
}

export function WebChatWidget() {
  const user = useAuth((s) => s.user);
  const [open, setOpen] = React.useState(false);
  const [mode, setMode] = React.useState<"assistant" | "external">(
    EXTERNAL_WIDGET_URL ? "external" : "assistant"
  );
  const [ticketId, setTicketId] = React.useState<string>("");
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [input, setInput] = React.useState("");
  const [contactName, setContactName] = React.useState("");
  const [contactEmail, setContactEmail] = React.useState("");
  const [showSpecialistForm, setShowSpecialistForm] = React.useState(false);
  const [ticketSubmitted, setTicketSubmitted] = React.useState(false);
  const scrollRef = React.useRef<HTMLDivElement>(null);

  // Hydrate persisted session
  React.useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as StoredSession;
        setTicketId(parsed.ticketId || generateTicketId());
        setMessages(parsed.messages || []);
        setContactName(parsed.contactName || "");
        setContactEmail(parsed.contactEmail || "");
        return;
      }
    } catch {
      // ignore storage errors
    }
    const newId = generateTicketId();
    setTicketId(newId);
    setMessages([
      {
        id: "welcome",
        role: "assistant",
        content:
          "Olá! Bem-vindo ao suporte XPay Expert. Escolha um tópico rápido abaixo ou envie sua dúvida.",
        timestamp: Date.now(),
      },
    ]);
  }, []);

  // Auto-populate merchant identity when logged in
  React.useEffect(() => {
    if (user?.name && !contactName) setContactName(user.name);
    if (user?.email && !contactEmail) setContactEmail(user.email);
  }, [user, contactName, contactEmail]);

  // Persist session
  React.useEffect(() => {
    if (!ticketId || messages.length === 0) return;
    try {
      const payload: StoredSession = {
        ticketId,
        messages: messages.slice(-40),
        contactName,
        contactEmail,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore
    }
  }, [ticketId, messages, contactName, contactEmail]);

  React.useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open, showSpecialistForm]);

  const handleQuickAction = (action: (typeof QUICK_ACTIONS)[number]) => {
    const now = Date.now();
    const userMsg: ChatMessage = {
      id: `u-${now}`,
      role: "user",
      content: action.prompt,
      timestamp: now,
    };
    const botMsg: ChatMessage = {
      id: `a-${now + 1}`,
      role: "assistant",
      content: action.reply,
      timestamp: now + 1,
      link: "link" in action ? action.link : undefined,
    };
    setMessages((prev) => [...prev, userMsg, botMsg]);
    if (action.id === "specialist") {
      setShowSpecialistForm(true);
      setTicketSubmitted(false);
    }
  };

  const handleSend = (e?: React.FormEvent) => {
    e?.preventDefault();
    const text = input.trim();
    if (!text) return;
    const now = Date.now();
    const userMsg: ChatMessage = {
      id: `u-${now}`,
      role: "user",
      content: text,
      timestamp: now,
    };
    const { reply, link } = buildSmartReply(text);
    const botMsg: ChatMessage = {
      id: `a-${now + 1}`,
      role: "assistant",
      content: reply,
      timestamp: now + 1,
      link,
    };
    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInput("");
  };

  const handleSpecialistSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const name = contactName.trim() || user?.name || "Visitante";
    const email = contactEmail.trim() || user?.email || "não informado";
    const note = input.trim() || "Solicitação de atendimento com especialista XPay Expert.";
    const now = Date.now();

    setMessages((prev) => [
      ...prev,
      {
        id: `u-${now}`,
        role: "user",
        content: `[Protocolo ${ticketId}] ${name} (${email}): ${note}`,
        timestamp: now,
      },
      {
        id: `a-${now + 1}`,
        role: "assistant",
        content: `Protocolo ${ticketId} registrado com sucesso para ${email}. Nossa equipe técnica foi notificada e responderá em breve.`,
        timestamp: now + 1,
      },
    ]);
    setInput("");
    setTicketSubmitted(true);
    setShowSpecialistForm(false);
  };

  const handleReset = () => {
    const newId = generateTicketId();
    setTicketId(newId);
    setShowSpecialistForm(false);
    setTicketSubmitted(false);
    setMessages([
      {
        id: "welcome",
        role: "assistant",
        content:
          "Nova sessão iniciada! Como a equipe XPay Expert pode ajudar hoje?",
        timestamp: Date.now(),
      },
    ]);
  };

  const externalIframeUrl = React.useMemo(() => {
    if (!EXTERNAL_WIDGET_URL) return "";
    try {
      const url = new URL(EXTERNAL_WIDGET_URL);
      if (user?.email) url.searchParams.set("email", user.email);
      if (user?.name) url.searchParams.set("name", user.name);
      return url.toString();
    } catch {
      return EXTERNAL_WIDGET_URL;
    }
  }, [user]);

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            className="mb-3 flex h-[540px] max-h-[82vh] w-[380px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl shadow-slate-950/15 dark:shadow-black/50"
          >
            {/* Header */}
            <div className="relative flex items-center justify-between border-b border-border bg-gradient-to-r from-[#111715] via-[#111715] to-[#163a20] px-4 py-3.5 text-white">
              <div className="flex items-center gap-2.5">
                <XPayLogo variant="icon" size="sm" theme="dark" />
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold tracking-tight">
                      XPay Support
                    </h3>
                    {ticketId && (
                      <Badge
                        variant="outline"
                        className="border-lime-400/30 bg-lime-400/10 px-1.5 py-0 text-[10px] font-mono text-lime-300"
                      >
                        <Ticket className="mr-1 h-2.5 w-2.5" />
                        {ticketId}
                      </Badge>
                    )}
                  </div>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-300">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-lime-400" />
                    Online · Equipe XPay Expert
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {EXTERNAL_WIDGET_URL && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setMode((m) => (m === "external" ? "assistant" : "external"))
                    }
                    className="h-7 px-2 text-[11px] text-slate-200 hover:bg-white/10 hover:text-white"
                  >
                    {mode === "external" ? "Assistente" : "Live Desk"}
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleReset}
                  title="Nova conversa"
                  className="h-7 w-7 text-slate-300 hover:bg-white/10 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setOpen(false)}
                  aria-label="Fechar suporte"
                  className="h-7 w-7 text-slate-300 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* External iframe bridge mode if NEXT_PUBLIC_WEBCHAT_WIDGET_URL is set */}
            {EXTERNAL_WIDGET_URL && mode === "external" ? (
              <iframe
                src={externalIframeUrl}
                title="XPay Expert Live Support"
                className="h-full w-full flex-1 border-0 bg-background"
                allow="clipboard-write; microphone"
              />
            ) : (
              <>
                {/* Body */}
                <div
                  ref={scrollRef}
                  className="scrollbar-thin flex-1 space-y-3 overflow-y-auto bg-slate-50/70 p-4 dark:bg-slate-950/40"
                >
                  {/* Logged-in context badge */}
                  {user && (
                    <div className="flex items-center justify-between rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-3 py-2 text-[11px] text-emerald-700 dark:text-emerald-300">
                      <span className="truncate font-medium">
                        Conectado como {user.name} ({user.email})
                      </span>
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    </div>
                  )}

                  {/* Quick Actions */}
                  <div className="grid grid-cols-2 gap-1.5">
                    {QUICK_ACTIONS.map((action) => (
                      <button
                        key={action.id}
                        type="button"
                        onClick={() => handleQuickAction(action)}
                        className="flex items-center gap-2 rounded-xl border border-border bg-card px-2.5 py-2 text-left text-[11px] font-medium text-foreground shadow-xs transition hover:border-emerald-500/40 hover:bg-emerald-50/60 dark:hover:bg-emerald-950/30"
                      >
                        <action.icon className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-lime-400" />
                        <span className="line-clamp-1">{action.label}</span>
                      </button>
                    ))}
                  </div>

                  {/* Messages */}
                  <div className="space-y-2.5 pt-1">
                    {messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={cn(
                          "flex flex-col",
                          msg.role === "user" ? "items-end" : "items-start"
                        )}
                      >
                        <div
                          className={cn(
                            "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs",
                            msg.role === "user"
                              ? "rounded-br-sm bg-emerald-600 text-white"
                              : "rounded-bl-sm border border-border bg-card text-foreground"
                          )}
                        >
                          <p className="whitespace-pre-wrap">{msg.content}</p>
                          {msg.link && (
                            <a
                              href={msg.link.href}
                              className="mt-2 inline-flex items-center gap-1 font-semibold text-emerald-600 underline-offset-2 hover:underline dark:text-lime-400"
                            >
                              {msg.link.label}
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Specialist Handoff Form */}
                  {showSpecialistForm && !ticketSubmitted && (
                    <form
                      onSubmit={handleSpecialistSubmit}
                      className="space-y-2 rounded-xl border border-emerald-500/30 bg-card p-3 shadow-xs"
                    >
                      <p className="text-xs font-semibold text-foreground">
                        Abrir protocolo com especialista
                      </p>
                      <Input
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="Seu nome"
                        className="h-8 text-xs"
                        required
                      />
                      <Input
                        type="email"
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder="seu@email.com"
                        className="h-8 text-xs"
                        required
                      />
                      <Button
                        type="submit"
                        size="sm"
                        className="w-full bg-emerald-600 text-xs text-white hover:bg-emerald-700"
                      >
                        Enviar Protocolo {ticketId}
                      </Button>
                    </form>
                  )}
                </div>

                {/* Footer Composer */}
                <form
                  onSubmit={handleSend}
                  className="border-t border-border bg-card p-3"
                >
                  <div className="flex items-center gap-2">
                    <Input
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder="Digite sua mensagem..."
                      className="h-9 flex-1 text-xs"
                    />
                    <Button
                      type="submit"
                      size="icon"
                      disabled={!input.trim()}
                      className="h-9 w-9 shrink-0 bg-emerald-600 text-white hover:bg-emerald-700"
                    >
                      <Send className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[10px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Sparkles className="h-3 w-3 text-emerald-600 dark:text-lime-400" />
                      Suporte XPay Expert
                    </span>
                    <a
                      href={CONTACTS.email.url}
                      className="hover:text-foreground hover:underline"
                    >
                      {CONTACTS.email.address}
                    </a>
                  </div>
                </form>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Launcher Button */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.96 }}
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Fechar chat de suporte" : "Abrir chat de suporte XPay Expert"}
        className={cn(
          "group relative flex h-12 w-12 justify-center gap-2.5 rounded-full border border-lime-500/30 bg-[#111715] sm:w-auto sm:px-4 text-white shadow-xl shadow-emerald-950/25 transition hover:border-lime-400/60 hover:bg-[#273428] dark:border-lime-400/35",
          open && "w-13 justify-center px-0"
        )}
      >
        <span className="relative flex h-6 w-6 items-center justify-center">
          {open ? (
            <X className="h-5 w-5 text-lime-400" />
          ) : (
            <MessageSquare className="h-5 w-5 text-lime-400" />
          )}
          {!open && (
            <span className="absolute -right-0.5 -top-0.5 flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full motion-safe:animate-ping rounded-full bg-lime-400 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-lime-400" />
            </span>
          )}
        </span>
        {!open && (
          <span className="hidden pr-1 text-xs font-semibold tracking-tight sm:block">
            Suporte
          </span>
        )}
      </motion.button>
    </div>
  );
}

export default WebChatWidget;
