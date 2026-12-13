"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { ArrowRight, ArrowUpRight, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PaymentIntelligenceDemo } from "./payment-intelligence-demo";

const AsciiStreamCanvas = dynamic(() => import("./ascii-stream-canvas"), { ssr: false });

export function PaymentIntelligenceHero({ onLogin }: { onLogin: () => void }) {
  const hero = useRef<HTMLElement>(null);
  const [loadStream, setLoadStream] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const section = hero.current;
    if (!section || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      setLoadStream(true);
      observer.disconnect();
    }, { rootMargin: "100px" });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={hero}
      aria-labelledby="hero-title"
      className="relative isolate overflow-hidden border-b border-[#232b55] bg-[#0a0a0a] text-[#e9eeff] selection:bg-[#2b5bff]/60"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_72%_58%,#202e66_0%,transparent_65%),radial-gradient(ellipse_at_94%_12%,#291437_0%,transparent_55%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#727fd91a_1px,transparent_1px),linear-gradient(to_bottom,#727fd91a_1px,transparent_1px)] bg-size-[52px_52px] opacity-45 mask-[linear-gradient(to_bottom,transparent,black_35%,black_72%,transparent)]" />
        {loadStream && <AsciiStreamCanvas paused={paused} />}
      </div>

      <div className="relative mx-auto grid max-w-6xl gap-6 px-4 pt-8 pb-12 sm:gap-10 sm:px-6 sm:pt-20 sm:pb-16 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-8 lg:px-8">
        <div className="min-w-0 [text-shadow:0_2px_20px_#090911]">
          <p className="font-mono text-xs font-medium tracking-[0.18em] text-[#b2c0ff] uppercase">
            XPAY · Payment Intelligence
          </p>
          <h1 id="hero-title" className="mt-4 text-balance text-[2.45rem] leading-[1.02] font-semibold tracking-[-0.05em] text-white sm:text-[3.6rem] lg:text-[3.9rem]">
            Uma plataforma. Pagamentos inteligentes.
          </h1>
          <p className="mt-5 max-w-md text-pretty text-base leading-relaxed text-[#d4ddf5] sm:text-lg">
            Observe transações, organize o roteamento e integre checkout, webhooks e dados financeiros por uma única API.
          </p>

          <div className="mt-6 flex flex-wrap gap-2.5 sm:mt-7">
            <Button size="lg" onClick={onLogin} className="h-11 border border-[#738dff] bg-[#2b51e0] text-white hover:bg-[#2344bd] focus-visible:ring-[#d3deff]">
              Acessar console <ArrowRight aria-hidden="true" />
            </Button>
            <Button size="lg" variant="outline" asChild className="h-11 border-[#727e9f] bg-[#101426] text-[#e9eeff] hover:bg-[#232b55] hover:text-white focus-visible:ring-[#d3deff] dark:border-[#727e9f] dark:bg-[#101426] dark:hover:bg-[#232b55]">
              <a href="/doc">Documentação <ArrowUpRight aria-hidden="true" /></a>
            </Button>
          </div>
        </div>

        <PaymentIntelligenceDemo />
        {loadStream && (
          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={() => setPaused(!paused)}
            aria-label={paused ? "Reproduzir animação ASCII" : "Pausar animação ASCII"}
            className="absolute right-3 bottom-2 size-9 text-[#d4ddf5] hover:bg-[#232b55] hover:text-white focus-visible:ring-[#d3deff] motion-reduce:hidden sm:right-6 lg:right-8"
          >
            {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
          </Button>
        )}
      </div>
    </section>
  );
}
