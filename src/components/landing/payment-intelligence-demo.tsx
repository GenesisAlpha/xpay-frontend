"use client";

import { useState } from "react";
import { Activity, ArrowRight, ChartNoAxesCombined, GitFork } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatusBadge } from "@/components/shared/badges";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/utils";

const ACTIVITY = [
  { day: "Seg", volume: 8420, attempts: 117, succeeded: 115 },
  { day: "Ter", volume: 10780, attempts: 148, succeeded: 144 },
  { day: "Qua", volume: 9540, attempts: 128, succeeded: 125 },
  { day: "Qui", volume: 13820, attempts: 183, succeeded: 180 },
  { day: "Sex", volume: 12680, attempts: 169, succeeded: 166 },
  { day: "Sáb", volume: 16720, attempts: 236, succeeded: 233 },
  { day: "Dom", volume: 14880, attempts: 197, succeeded: 195 },
];

const PAYMENTS = [
  { id: "demo_obs_1042", origin: "Importação", amount: 89, status: "succeeded" },
  { id: "demo_xp_1043", origin: "XPAY", amount: 129, status: "pending" },
  { id: "demo_obs_1044", origin: "Webhook externo", amount: 46.5, status: "failed" },
];

const ROUTING_SCENARIOS = [
  {
    id: "card",
    label: "Cartão em EUR",
    providers: [
      {
        name: "Provedor A",
        route: "Selecionado",
        detail: "Conta da loja, EUR habilitado e prioridade 1.",
        health: "operational",
      },
      {
        name: "Provedor B",
        route: "Reserva",
        detail: "EUR habilitado. Disponível para novas tentativas elegíveis.",
        health: "operational",
      },
      {
        name: "Provedor C",
        route: "Excluído",
        detail: "Indisponível neste cenário.",
        health: "outage",
      },
    ],
  },
  {
    id: "timeout",
    label: "Tempo de resposta excedido",
    providers: [
      {
        name: "Provedor A",
        route: "Aguardando reconciliação",
        detail: "A tentativa foi enviada e pode ter sido processada. O resultado precisa ser confirmado.",
        health: "degraded",
      },
      {
        name: "Provedor B",
        route: "Nova tentativa bloqueada",
        detail: "Está disponível, mas a mesma cobrança aguarda o resultado da tentativa anterior.",
        health: "operational",
      },
    ],
  },
];

const totals = ACTIVITY.reduce(
  (sum, item) => ({
    volume: sum.volume + item.volume,
    attempts: sum.attempts + item.attempts,
    succeeded: sum.succeeded + item.succeeded,
  }),
  { volume: 0, attempts: 0, succeeded: 0 },
);
const maxVolume = Math.max(...ACTIVITY.map(({ volume }) => volume));

const metrics = [
  { label: "Volume bruto", value: formatCurrency(totals.volume), accent: "text-[#e9eeff]" },
  { label: "Taxa de sucesso", value: formatPercent(100 * totals.succeeded / totals.attempts), accent: "text-[#aebfff]" },
  { label: "Tentativas", value: formatNumber(totals.attempts), accent: "text-[#edb6ff]" },
];

const contentClass = "m-0 min-w-0 p-3 sm:p-5 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#aebfff]";
const triggerClass = "h-9 rounded-md px-2 text-[11px] text-[#bbc6de] data-[state=active]:bg-[#232b55] data-[state=active]:text-[#e9eeff] dark:data-[state=active]:bg-[#232b55] dark:data-[state=active]:text-[#e9eeff] sm:text-xs";

function DemoOverview() {
  return (
    <TabsContent value="overview" className={contentClass}>
      <dl className="grid grid-cols-3 gap-1.5 sm:gap-2">
        {metrics.map(({ label, value, accent }) => (
          <div key={label} className="min-w-0 rounded-lg border border-[#27304c] bg-[#101426] p-2 sm:p-3">
            <dt className="text-[10px] font-medium text-[#a0a8bf] sm:text-xs">{label}</dt>
            <dd className={`mt-1 break-words font-mono text-xs font-semibold tabular-nums sm:text-sm ${accent}`}>{value}</dd>
          </div>
        ))}
      </dl>
      <figure className="mt-4 rounded-lg border border-[#27304c] bg-[#101426] px-3 pt-3 pb-2 sm:px-4">
        <figcaption className="flex items-center justify-between gap-2 text-xs font-medium">
          <span>Volume de pagamentos</span>
          <span className="text-[#a0a8bf]">Semana simulada</span>
        </figcaption>
        <ol className="mt-3 grid grid-cols-7 gap-2">
          {ACTIVITY.map(({ day, volume }) => (
            <li key={day} className="min-w-0 text-center">
              <div className="flex h-14 items-end justify-center border-b border-[#313b5a] sm:h-20" aria-hidden="true">
                <div
                  className="w-full max-w-8 rounded-t-sm bg-linear-to-t from-[#2b5bff] to-[#ad97ff]"
                  style={{ height: `${100 * volume / maxVolume}%` }}
                />
              </div>
              <span className="mt-1 inline-block text-[10px] text-[#bbc6de]">{day}</span>
              <span className="sr-only"> {formatCurrency(volume)}</span>
            </li>
          ))}
        </ol>
      </figure>
    </TabsContent>
  );
}

function DemoObserve() {
  return (
    <TabsContent value="observe" className={contentClass}>
      <h3 className="text-sm font-semibold">Origem das transações</h3>
      <p className="mt-1 text-xs text-[#bbc6de]">Compare operações externas observadas e pagamentos executados pela XPAY.</p>
      <div className="mt-3 rounded-lg border border-[#27304c] bg-[#101426] p-1 sm:p-2">
        <Table className="text-[11px] sm:text-xs" aria-label="Transações de demonstração">
          <TableHeader>
            <TableRow className="border-[#27304c] hover:bg-transparent">
              <TableHead scope="col" className="h-8 text-[#bbc6de]">Origem</TableHead>
              <TableHead scope="col" className="h-8 text-[#bbc6de]">Valor</TableHead>
              <TableHead scope="col" className="h-8 text-[#bbc6de]">Estado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {PAYMENTS.map(({ id, origin, amount, status }) => (
              <TableRow key={id} className="border-[#27304c] hover:bg-transparent">
                <TableCell className="whitespace-normal">
                  <div>{origin}</div>
                  <div className="font-mono text-[10px] text-[#a0a8bf]">{id}</div>
                </TableCell>
                <TableCell className="font-mono tabular-nums">{formatCurrency(amount)}</TableCell>
                <TableCell><StatusBadge status={status} className="text-[10px]" /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </TabsContent>
  );
}

function DemoOrchestrate() {
  const [scenarioId, setScenarioId] = useState(ROUTING_SCENARIOS[0].id);
  const scenario = ROUTING_SCENARIOS.find(({ id }) => id === scenarioId) ?? ROUTING_SCENARIOS[0];

  return (
    <TabsContent value="orchestrate" className={contentClass}>
      <h3 className="text-sm font-semibold">Roteamento e saúde dos provedores</h3>
      <label className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#bbc6de]">
        Cenário simulado
        <select
          value={scenarioId}
          onChange={(event) => setScenarioId(event.target.value)}
          className="max-w-full rounded-md border border-[#495879] bg-[#101426] p-1.5 text-[#e9eeff] outline-offset-2 focus-visible:outline-2 focus-visible:outline-[#aebfff]"
        >
          {ROUTING_SCENARIOS.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
        </select>
      </label>
      <ul className="mt-3 space-y-2" aria-live="polite">
        {scenario.providers.map(({ name, route, detail, health }) => (
          <li key={name} className="rounded-lg border border-[#27304c] bg-[#101426] p-2.5">
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                {name}
                <ArrowRight aria-hidden="true" className="size-3 text-[#a0a8bf]" />
                <span className="text-[#aebfff]">{route}</span>
              </div>
              <StatusBadge status={health} className="text-[10px]" />
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[#bbc6de]">{detail}</p>
          </li>
        ))}
      </ul>
    </TabsContent>
  );
}

export function PaymentIntelligenceDemo() {
  return (
    <Card
      id="demo"
      role="region"
      aria-labelledby="demo-title"
      aria-describedby="demo-disclosure"
      className="scroll-mt-24 gap-0 overflow-hidden border-[#354776] bg-[#0d1222] p-0 text-[#e9eeff] shadow-[0_24px_70px_-12px_#03040d]"
    >
      <div className="flex items-center justify-between gap-3 border-b border-[#27304c] px-3 py-3 sm:px-5">
        <div className="min-w-0">
          <h2 id="demo-title" className="text-sm font-semibold sm:text-base">Console XPAY</h2>
          <p id="demo-disclosure" className="mt-0.5 text-[11px] text-[#a0a8bf]">Dados sintéticos. Nenhuma operação financeira.</p>
        </div>
        <Badge variant="outline" className="border-[#9982e4] bg-[#232b55] font-mono text-[#eed9ff]">DEMO</Badge>
      </div>
      <Tabs defaultValue="overview" className="min-w-0 gap-0">
        <TabsList aria-label="Áreas da demonstração" className="grid h-auto w-full grid-cols-3 gap-1 rounded-none border-b border-[#27304c] bg-[#101426] px-2 py-2 sm:px-4">
          <TabsTrigger value="overview" className={triggerClass}>
            <ChartNoAxesCombined aria-hidden="true" className="hidden size-3.5 min-[360px]:block" /> Visão geral
          </TabsTrigger>
          <TabsTrigger value="observe" className={triggerClass}>
            <Activity aria-hidden="true" className="hidden size-3.5 min-[360px]:block" /> Observe
          </TabsTrigger>
          <TabsTrigger value="orchestrate" className={triggerClass}>
            <GitFork aria-hidden="true" className="hidden size-3.5 min-[360px]:block" /> Orchestrate
          </TabsTrigger>
        </TabsList>
        <DemoOverview />
        <DemoObserve />
        <DemoOrchestrate />
      </Tabs>
    </Card>
  );
}
