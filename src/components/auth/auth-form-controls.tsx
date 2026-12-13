"use client";

import { type ComponentProps, type ReactNode, useId, useState } from "react";
import { Eye, EyeOff, LoaderCircle, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import styles from "./auth.module.css";

export function AuthPanel({ children }: { children: ReactNode }) {
  return <section aria-labelledby="auth-title" className={styles.panel}>{children}</section>;
}

export function AuthHeading({ title, description, titleRef }: {
  title: string;
  description: string;
  titleRef?: React.Ref<HTMLHeadingElement>;
}) {
  return (
    <div className="mb-6">
      <h1 ref={titleRef} id="auth-title" tabIndex={-1} className="text-balance text-[2rem] leading-[1.06] font-semibold tracking-[-0.04em] text-[var(--auth-ink)] focus:outline-none sm:text-[2.45rem]">{title}</h1>
      <p className="mt-2 text-sm leading-relaxed text-[var(--auth-muted)]">{description}</p>
    </div>
  );
}

export function AuthField({ label, icon: Icon, error, action, ...input }: ComponentProps<typeof Input> & {
  label: string;
  icon?: LucideIcon;
  error?: string;
  action?: ReactNode;
}) {
  const t = useT();
  const id = useId();
  const [shown, setShown] = useState(false);
  const password = input.type === "password";
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <label htmlFor={id} className="text-sm font-medium">{label}</label>
        {action}
      </div>
      <div className="relative">
        {Icon && <Icon aria-hidden="true" className="pointer-events-none absolute inset-s-3 top-1/2 size-4 -translate-y-1/2 text-[var(--auth-muted)]" />}
        <Input
          {...input}
          id={id}
          type={password && shown ? "text" : input.type}
          aria-invalid={Boolean(error)}
          aria-describedby={errorId ?? input["aria-describedby"]}
          className={cn(
            "h-11 rounded-lg border-[var(--auth-hairline)] bg-[#0d130f] text-[var(--auth-ink)] placeholder:text-[#88948b] dark:bg-[#0d130f] aria-invalid:border-rose-400 dark:aria-invalid:border-rose-400",
            Icon && "ps-10",
            password && "pe-12",
          )}
        />
        {password && (
          <button
            type="button"
            className="absolute end-1 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-md text-[var(--auth-muted)] hover:text-[var(--auth-ink)]"
            onClick={() => setShown(!shown)}
            aria-label={`${t(shown ? "auth.hidePassword" : "auth.showPassword")} · ${label}`}
            aria-pressed={shown}
          >
            {shown ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
          </button>
        )}
      </div>
      {error && <p id={errorId} role="alert" className="text-xs text-rose-200">{error}</p>}
    </div>
  );
}

export function AuthSubmit({ pending = false, children }: { pending?: boolean; children: ReactNode }) {
  const t = useT();
  return (
    <Button type="submit" disabled={pending} aria-busy={pending} className="mt-1 h-11 w-full rounded-lg bg-[var(--auth-lime)] font-semibold text-[#131b0b] hover:bg-[#b6fa38]">
      {pending ? <><LoaderCircle aria-hidden="true" className="motion-safe:animate-spin" />{t("common.loading")}</> : children}
    </Button>
  );
}

export function AuthFeedback({ children, tone = "error" }: { children: ReactNode; tone?: "error" | "success" }) {
  return (
    <p
      role={tone === "success" ? "status" : "alert"}
      className={cn("rounded-lg border px-3 py-2.5 text-sm",
        tone === "success" ? "border-emerald-600/60 bg-emerald-950/35 text-emerald-100" : "border-rose-600/60 bg-rose-950/35 text-rose-100")}
    >
      {children}
    </p>
  );
}

export const authLink = "inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-[var(--auth-lime)] underline-offset-4 hover:underline";
