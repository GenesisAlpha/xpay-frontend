"use client";

import { useState } from "react";
import { Activity, Wallet, CircleCheck, ArrowRight, ChartNoAxesCombined, GitFork } from "lucide-react";
import { XPayLogo } from "@/components/brand/XPayLogo";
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
  { label: "Volume bruto", value: formatCurrency(totals.volume), icon: Wallet, accent: "text-[#f5d98b]", series: ACTIVITY.map(x => x.volume) },
  { label: "Taxa de sucesso", value: formatPercent(100 * totals.succeeded / totals.attempts), icon: CircleCheck, accent: "text-[#a8f000]", series: ACTIVITY.map(x => x.succeeded / x.attempts) },
  { label: "Tentativas", value: formatNumber(totals.attempts), icon: Activity, accent: "text-[#f5d98b]", series: ACTIVITY.map(x => x.attempts) },
];

const contentClass = "m-0 min-w-0 p-4 sm:p-6 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#a8f000]";
const triggerClass = "h-9 rounded-lg px-2 text-[11px] text-[#c4cdc6] data-[state=active]:bg-[#2c381c] data-[state=active]:text-[#c6f755] dark:data-[state=active]:bg-[#2c381c] dark:data-[state=active]:text-[#c6f755] sm:text-sm sm:px-4";

function curve(series: number[], height: number, floor = 0) {
  const top = Math.max(...series);
  const step = 600 / (series.length - 1);
  const ys = series.map(v => height - (v - floor) / (top - floor) * height);
  return ys.reduce((line, y, i) => i === 0 ? "M0 " + y :
    line + " C" + [(i - .55) * step, ys[i-1], (i - .45) * step, y, i * step, y].join(" "), "");
}

function DemoOverview() {
  const [selected, setSelected] = useState(ACTIVITY.length - 1);
  const volume = ACTIVITY[selected].volume;
  const path = curve(metrics[0].series, 126);
  return (
    <TabsContent value="overview" className={contentClass}>
      <dl className="grid gap-2 sm:grid-cols-3 sm:gap-4">
        {metrics.map(({ label, value, icon: Icon, accent, series }) => (
          <div key={label} className="relative flex min-w-0 items-center justify-between gap-1 rounded-xl border border-[#2a332c] bg-[#151b17] px-3 py-3 sm:block sm:p-5">
            <dt className="flex items-center gap-2 text-xs font-medium text-[#c2ccc4] sm:text-sm">
              <Icon className={accent} size={17} aria-hidden />{label}
            </dt>
            <dd className="font-semibold tracking-tight tabular-nums sm:mt-2 sm:text-xl lg:text-3xl">{value}</dd>
            <svg viewBox="0 -3 600 42" preserveAspectRatio="none" className={"absolute right-5 bottom-5 hidden h-9 w-[29%] lg:block " + accent} aria-hidden>
              <path d={curve(series, 35, Math.min(...series))} vectorEffect="non-scaling-stroke" fill="none" stroke="currentColor" strokeWidth={1.7} />
            </svg>
          </div>
        ))}
      </dl>
      <div className="mt-4 grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        <figure className="rounded-xl border border-[#2a332c] bg-[#111713] p-4 sm:p-5">
          <figcaption className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
            Volume de pagamentos
            <span className="text-xs font-normal text-[#b4bfb5]">Semana simulada</span>
          </figcaption>
          <p className="mt-3 font-mono text-sm text-[#c9fa58]" aria-live="polite">{ACTIVITY[selected].day} · {formatCurrency(volume)}</p>
          <div className="relative mx-2 mt-2 h-40">
            <svg viewBox="0 -12 600 138" preserveAspectRatio="none" className="absolute inset-0 h-[132px] w-full overflow-visible" aria-hidden>
              <defs><linearGradient id="demo-lime" x1="0" y1="0" x2="0" y2="1">
                <stop stopColor="#a8f000" stopOpacity=".27"/><stop offset="1" stopColor="#a8f000" stopOpacity="0"/>
              </linearGradient></defs>
              {[0, 42, 84, 126].map(y => <path key={y} d={"M0 " + y + "h600"} stroke="#344035" strokeDasharray="4 5" />)}
              <path d={path + "V126H0Z"} fill="url(#demo-lime)" />
              <path d={path} fill="none" stroke="#a8f000" strokeWidth={2.1} vectorEffect="non-scaling-stroke" />
            </svg>
            {ACTIVITY.map(({day, volume}, i) => (
              <button type="button" key={day} onMouseEnter={() => setSelected(i)} onFocus={() => setSelected(i)}
                onClick={() => setSelected(i)} aria-label={day + " " + formatCurrency(volume)} aria-pressed={i === selected}
                style={{left: (i / (ACTIVITY.length - 1) * 100) + "%"}}
                className="absolute top-0 flex h-full w-1/7 max-w-12 -translate-x-1/2 items-end justify-center text-[11px] text-[#b4bfb5] aria-pressed:text-[#c9fa58]">
                <span className={"absolute size-2.5 rounded-full border-2 border-[#a8f000] " + (i === selected ? "bg-[#a8f000] shadow-[0_0_12px_#a8f000]" : "bg-[#101711]")}
                  style={{top: (132 - (volume / maxVolume * 126 / 138 * 132) - 5) + "px"}} />
                {day}
              </button>
            ))}
          </div>
        </figure>
        <div className="rounded-xl border border-[#2a332c] bg-[#111713] p-4 sm:p-5">
          <h3 className="text-sm font-semibold">Transações recentes</h3>
          {PAYMENTS.map(({id, origin, amount, status}) => (
            <div key={id} className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#2a332c] pt-3 text-sm">
              <div>{origin}<p className="font-mono text-[11px] text-[#b4bfb5]">{id}</p></div>
              <div className="flex flex-col items-end gap-1">{formatCurrency(amount)}<StatusBadge status={status} className="text-[10px]" /></div>
            </div>
          ))}
        </div>
      </div>
    </TabsContent>
  );
}

function DemoObserve() {
  return (
    <TabsContent value="observe" className={contentClass}>
      <h3 className="text-sm font-semibold">Origem das transações</h3>
      <p className="mt-1 text-xs text-[#c9d0c8]">Compare operações externas observadas e pagamentos executados pela XPAY.</p>
      <div className="mt-3 rounded-lg border border-[#303a30] bg-[#151b17] p-1 sm:p-2">
        <Table className="text-[11px] sm:text-xs" aria-label="Transações de demonstração">
          <TableHeader>
            <TableRow className="border-[#303a30] hover:bg-transparent">
              <TableHead scope="col" className="h-8 text-[#c9d0c8]">Origem</TableHead>
              <TableHead scope="col" className="h-8 text-[#c9d0c8]">Valor</TableHead>
              <TableHead scope="col" className="h-8 text-[#c9d0c8]">Estado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {PAYMENTS.map(({ id, origin, amount, status }) => (
              <TableRow key={id} className="border-[#303a30] hover:bg-transparent">
                <TableCell className="whitespace-normal">
                  <div>{origin}</div>
                  <div className="font-mono text-[10px] text-[#afbbad]">{id}</div>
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
      <label className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#c9d0c8]">
        Cenário simulado
        <select
          value={scenarioId}
          onChange={(event) => setScenarioId(event.target.value)}
          className="max-w-full rounded-md border border-[#63725d] bg-[#151b17] p-1.5 text-[#f7f8f2] outline-offset-2 focus-visible:outline-2 focus-visible:outline-[#c6f755]"
        >
          {ROUTING_SCENARIOS.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
        </select>
      </label>
      <ul className="mt-3 space-y-2" aria-live="polite">
        {scenario.providers.map(({ name, route, detail, health }) => (
          <li key={name} className="rounded-lg border border-[#303a30] bg-[#151b17] p-2.5">
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                {name}
                <ArrowRight aria-hidden="true" className="size-3 text-[#afbbad]" />
                <span className="text-[#c6f755]">{route}</span>
              </div>
              <StatusBadge status={health} className="text-[10px]" />
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[#c9d0c8]">{detail}</p>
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
      className="scroll-mt-24 gap-0 overflow-hidden rounded-2xl border-[#474938] bg-[#0d120f] p-0 text-[#f7f8f2] shadow-[0_24px_70px_-12px_#000]"
    >
      <Tabs defaultValue="overview" className="min-w-0 gap-0">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#30382f] bg-linear-to-r from-[#1e231b] to-[#101712] px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <XPayLogo variant="icon" size="sm" />
            <h2 id="demo-title" className="text-base font-semibold tracking-tight sm:text-xl">Command Center</h2>
            <Badge variant="outline" className="border-[#e7c26366] bg-[#d4af3712] font-mono tracking-widest text-[#f5d98b]">DEMO</Badge>
          </div>
          <TabsList aria-label="Áreas da demonstração" className="grid h-auto w-full grid-cols-3 gap-1 rounded-xl border border-[#333c33] bg-[#080c09] p-1 sm:w-fit">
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
        </div>
        <DemoOverview />
        <DemoObserve />
        <DemoOrchestrate />
      </Tabs>
      <p id="demo-disclosure" className="px-4 pb-4 text-xs text-[#b4bfb5] sm:px-6">Dados sintéticos. Nenhuma operação financeira.</p>
    </Card>
  );
}
