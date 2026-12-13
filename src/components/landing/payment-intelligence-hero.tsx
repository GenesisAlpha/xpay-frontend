"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { CodeXml, Pause, Play } from "lucide-react";
import { PaymentIntelligenceDemo } from "./payment-intelligence-demo";
import styles from "./hero.module.css";

const XPayFinancialDataStream = dynamic(() => import("./ascii-stream-canvas"), { ssr: false });

export function PaymentIntelligenceHero() {
  const scene = useRef<HTMLDivElement>(null);
  const [loadStream, setLoadStream] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const section = scene.current;
    if (!section || !("IntersectionObserver" in window) || !("ResizeObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      setLoadStream(true);
      observer.disconnect();
    }, { rootMargin: "100px" });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <section aria-labelledby="hero-title" className={styles.hero}>
      <div ref={scene} className={styles.scene}>
        <div className={styles.visual} aria-hidden="true">
          <Image className={styles.globe} alt="" src="/brand/global-network.webp" width={2304} height={1728} unoptimized fetchPriority="high" loading="eager" />
          <div className={styles.reflection} />
          <Image className={styles.mark} alt="" src="/brand/xpay-symbol.svg" width={720} height={510} unoptimized loading="eager" />
        </div>
        <div className={styles.stream}>
          {loadStream && <XPayFinancialDataStream paused={paused} />}
        </div>
        <div className={styles.copy}>
          <p className={styles.eyebrow} lang="en">Global Payment Infrastructure</p>
          <h1 id="hero-title" lang="en" className={styles.title}>
            Connect. <span>Orchestrate.</span> <span>Evolve.</span>
          </h1>
          <p className={styles.lead}>Conecte provedores, defina rotas e acompanhe os pagamentos de todas as suas lojas num só painel.</p>
          <div className={styles.controls}>
            <a href="#demo"><Play size={16} fill="currentColor" aria-hidden />Explorar demo</a>
            <a href="/doc"><CodeXml size={19} aria-hidden />Documentação</a>
          </div>
        </div>
        {loadStream && (
          <button
            type="button"
            onClick={() => setPaused(!paused)}
            aria-label={paused ? "Reproduzir animação ASCII" : "Pausar animação ASCII"}
            className={styles.pause}
          >
            {paused ? <Play aria-hidden size={14} /> : <Pause aria-hidden size={14} />}
          </button>
        )}
      </div>
      <div className={styles.panel}>
        <PaymentIntelligenceDemo />
      </div>
    </section>
  );
}
