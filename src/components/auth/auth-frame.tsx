"use client";

import Image from "next/image";
import { ArrowLeft, GitMerge, Layers3, ShieldCheck } from "lucide-react";
import { XPayLogo } from "@/components/brand/XPayLogo";
import { LanguageSwitcher } from "@/components/shared/language-switcher";
import { useLocale, useT } from "@/lib/i18n";
import styles from "./auth.module.css";

type AuthFrameProps = {
  children: React.ReactNode;
  onHome?: () => void;
};

export function AuthFrame({ children, onHome }: AuthFrameProps) {
  const t = useT();
  const locale = useLocale();
  const homeLabel = <><ArrowLeft aria-hidden="true" className="size-4" />{t("auth.backHome")}</>;

  return (
    <div lang={locale} className={styles.workspace}>
      <aside className={styles.showcase} aria-labelledby="auth-brand-title">
        <XPayLogo variant="full" size="md" />
        <div className={styles.art} aria-hidden="true">
          <div className={styles.orbit} />
          <Image src="/brand/xpay-emblem.svg" alt="" width={430} height={430} className={styles.emblem} />
        </div>
        <div className={styles.brandCopy}>
          <p className={styles.kicker}>XPay.Expert</p>
          <h2 id="auth-brand-title">Global Payment<br />Infrastructure</h2>
          <div aria-hidden="true" className={styles.motto}>Connect <span>·</span> Orchestrate <span>·</span> Evolve</div>
        </div>
        <ul className={styles.capabilities}>
          <li><GitMerge aria-hidden="true" />{t("auth.scopeRouting")}</li>
          <li><Layers3 aria-hidden="true" />{t("auth.scopeStores")}</li>
          <li><ShieldCheck aria-hidden="true" />{t("auth.scopeAccess")}</li>
        </ul>
      </aside>

      <main className={styles.main}>
        <header className={styles.toolbar}>
          <div className={styles.mobileLogo}><XPayLogo variant="full" size="sm" /></div>
          <div className={styles.toolbarActions}>
            {onHome ? (
              <button type="button" onClick={onHome} className={styles.backLink}>{homeLabel}</button>
            ) : (
              <a href="/" className={styles.backLink}>{homeLabel}</a>
            )}
            <LanguageSwitcher />
          </div>
        </header>
        <div className={styles.formShell}>{children}</div>
      </main>
    </div>
  );
}
