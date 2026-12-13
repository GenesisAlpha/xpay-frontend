"use client";

import { useEffect, useRef, useState } from "react";
import { type SubmitHandler, useForm } from "react-hook-form";
import { ArrowLeft, ArrowRight, Building2, LockKeyhole, Mail, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/stores/auth";
import { useUi } from "@/stores/ui";
import { useI18n, useT } from "@/lib/i18n";
import { xpApi } from "@/lib/api/xpApi";
import { cn } from "@/lib/utils";
import type { ApiError } from "@/types";
import { AuthFrame } from "./auth-frame";
import { AuthFeedback, AuthField, AuthHeading, AuthPanel, AuthSubmit, authLink } from "./auth-form-controls";

type LoginValues = { email: string; password: string; remember: boolean };
type RegisterValues = { name: string; companyName: string; email: string; password: string; confirmation: string; terms: boolean };
type ResetValues = { password: string; confirmation: string };

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const bcryptByteLimit = 72;

function approvedDocumentUrl(value: string | undefined) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password) return url.href;
  } catch {}
  return undefined;
}

const termsUrl = approvedDocumentUrl(process.env.NEXT_PUBLIC_XPAY_TERMS_URL);
const privacyUrl = approvedDocumentUrl(process.env.NEXT_PUBLIC_XPAY_PRIVACY_URL);

function SignIn() {
  const t = useT();
  const login = useAuth((state) => state.login);
  const setAppView = useUi((state) => state.setAppView);
  const [failure, setFailure] = useState<string>();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginValues>({
    defaultValues: { email: "", password: "", remember: false },
  });

  const submit: SubmitHandler<LoginValues> = async ({ email, password, remember }) => {
    setFailure(undefined);
    try {
      const user = await login(email.trim(), password, remember);
      setAppView(user.role === "admin" ? "admin" : "merchant");
    } catch (error) {
      setFailure(t((error as ApiError)?.status === 401 ? "auth.signinFailedDesc" : "auth.requestFailed"));
    }
  };

  return (
    <>
      <AuthHeading title={t("auth.loginTitle")} description={t("auth.loginSubtitle")} />
      <form onSubmit={handleSubmit(submit)} noValidate>
        <fieldset disabled={isSubmitting} className="space-y-4">
          <AuthField label={t("auth.email")} icon={Mail} type="email" autoComplete="username" error={errors.email?.message}
            {...register("email", { required: t("auth.emailInvalid"), validate: (value) => emailPattern.test(value.trim()) || t("auth.emailInvalid") })} />
          <AuthField label={t("auth.password")} icon={LockKeyhole} type="password" autoComplete="current-password" error={errors.password?.message}
            action={<button type="button" onClick={() => setAppView("forgot")} className={authLink}>{t("auth.forgot")}</button>}
            {...register("password", { required: t("auth.passwordRequired") })} />
          <label className="flex items-start gap-2.5 text-sm text-[var(--auth-muted)]">
            <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-[var(--auth-lime)]" {...register("remember")} />
            {t("auth.keepSignedIn")}
          </label>
          {failure && <AuthFeedback>{failure}</AuthFeedback>}
          <AuthSubmit pending={isSubmitting}><span>{t("auth.signinBtn")}</span><ArrowRight aria-hidden="true" /></AuthSubmit>
        </fieldset>
      </form>
    </>
  );
}

function Registration() {
  const t = useT();
  const registerAccount = useAuth((state) => state.register);
  const setAppView = useUi((state) => state.setAppView);
  const [stage, setStage] = useState<1 | 2>(1);
  const [failure, setFailure] = useState<string>();
  const title = useRef<HTMLHeadingElement>(null);
  const changedStage = useRef(false);
  const { register, handleSubmit, trigger, getValues, formState: { errors, isSubmitting } } = useForm<RegisterValues>({
    defaultValues: { name: "", companyName: "", email: "", password: "", confirmation: "", terms: false },
  });

  useEffect(() => {
    if (changedStage.current) title.current?.focus();
  }, [stage]);

  async function continueRegistration(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!await trigger(["name", "companyName", "email"], { shouldFocus: true })) return;
    changedStage.current = true;
    setStage(2);
  }

  const submit: SubmitHandler<RegisterValues> = async ({ name, email, password, companyName }) => {
    setFailure(undefined);
    try {
      await registerAccount({ name: name.trim(), email: email.trim().toLowerCase(), password, companyName: companyName.trim() });
      setAppView("merchant");
    } catch {
      setFailure(t("auth.registerFailedDesc"));
    }
  };

  return (
    <>
      <ol aria-label={t("auth.signupSteps")} className="mb-6 grid grid-cols-2 gap-3">
        {[{ number: 1, label: t("auth.signupDetails") }, { number: 2, label: t("auth.signupSecurity") }].map(({ number, label }) => (
          <li key={number} aria-current={stage === number ? "step" : undefined}
            className={cn("border-t-2 pt-2 text-xs font-medium", stage === number ? "border-[var(--auth-lime)] text-[var(--auth-ink)]" : "border-[var(--auth-hairline)] text-[var(--auth-muted)]")}>{label}</li>
        ))}
      </ol>
      {stage === 1 ? (
        <>
          <AuthHeading titleRef={title} title={t("auth.registerTitle")} description={t("auth.signupIntro")} />
          <form onSubmit={continueRegistration} noValidate className="space-y-4">
            <AuthField label={t("auth.fullName")} icon={UserRound} autoComplete="name" error={errors.name?.message}
              {...register("name", { validate: (value) => value.trim().length >= 2 || t("auth.nameRequired"), maxLength: { value: 100, message: t("auth.valueTooLong") } })} />
            <AuthField label={t("auth.companyName")} icon={Building2} autoComplete="organization" error={errors.companyName?.message}
              {...register("companyName", { validate: (value) => value.trim().length >= 2 || t("auth.companyRequired"), maxLength: { value: 120, message: t("auth.valueTooLong") } })} />
            <AuthField label={t("auth.email")} icon={Mail} type="email" autoComplete="email" error={errors.email?.message}
              {...register("email", { validate: (value) => emailPattern.test(value.trim()) || t("auth.emailInvalid") })} />
            <AuthSubmit>{t("auth.continue")}<ArrowRight aria-hidden="true" /></AuthSubmit>
          </form>
        </>
      ) : (
        <>
          <AuthHeading titleRef={title} title={t("auth.signupSecurityTitle")} description={t("auth.signupSecurityIntro")} />
          <form onSubmit={handleSubmit(submit)} noValidate>
            <fieldset disabled={isSubmitting} className="space-y-4">
              <AuthField label={t("auth.password")} icon={LockKeyhole} type="password" autoComplete="new-password" error={errors.password?.message}
                {...register("password", { validate: (value) => value.length >= 8 && new TextEncoder().encode(value).length <= bcryptByteLimit || t("auth.passwordRange") })} />
              <AuthField label={t("auth.confirmPassword")} icon={LockKeyhole} type="password" autoComplete="new-password" error={errors.confirmation?.message}
                {...register("confirmation", { validate: (value) => value === getValues("password") || t("auth.passwordMismatch") })} />
              <div className="rounded-lg border border-[var(--auth-hairline)] bg-[#0d130f] p-3">
                <label className="flex items-start gap-2.5 text-sm text-[var(--auth-ink)]">
                  <input
                    type="checkbox"
                    aria-invalid={Boolean(errors.terms)}
                    aria-describedby={errors.terms ? "auth-terms-error" : undefined}
                    className="mt-0.5 size-4 shrink-0 accent-[var(--auth-lime)]"
                    {...register("terms", { required: t("auth.termsRequired") })}
                  />
                  {t("auth.termsAgreement")}
                </label>
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 ps-6">
                  {termsUrl && <a href={termsUrl} target="_blank" rel="noreferrer" className={authLink}>{t("auth.terms")}</a>}
                  {privacyUrl && <a href={privacyUrl} target="_blank" rel="noreferrer" className={authLink}>{t("auth.privacy")}</a>}
                  {(!termsUrl || !privacyUrl) && <a href="/support" target="_blank" rel="noreferrer" className={authLink}>{t("auth.requestTerms")}</a>}
                </div>
                {errors.terms && <p id="auth-terms-error" role="alert" className="mt-2 ps-6 text-xs text-rose-200">{errors.terms.message}</p>}
              </div>
              {failure && <AuthFeedback>{failure}</AuthFeedback>}
              <AuthSubmit pending={isSubmitting}>{t("auth.createAccount")}<ArrowRight aria-hidden="true" /></AuthSubmit>
              <Button type="button" variant="ghost" onClick={() => setStage(1)} className="h-10 w-full text-[var(--auth-muted)] hover:bg-[#212d24] hover:text-[var(--auth-ink)]">
                <ArrowLeft aria-hidden="true" />{t("auth.editDetails")}
              </Button>
            </fieldset>
          </form>
        </>
      )}
    </>
  );
}

function ForgotPassword() {
  const t = useT();
  const setAppView = useUi((state) => state.setAppView);
  const [sent, setSent] = useState(false);
  const [failure, setFailure] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<{ email: string }>({ defaultValues: { email: "" } });

  async function submit({ email }: { email: string }) {
    setFailure(false);
    try {
      await xpApi.auth.forgot(email.trim());
      setSent(true);
    } catch {
      setFailure(true);
    }
  }

  return (
    <>
      <AuthHeading title={t("auth.forgotTitle")} description={t("auth.forgotIntro")} />
      {sent ? (
        <AuthFeedback tone="success">{t("auth.forgotNeutral")}</AuthFeedback>
      ) : (
        <form onSubmit={handleSubmit(submit)} noValidate>
          <fieldset disabled={isSubmitting} className="space-y-4">
            <AuthField label={t("auth.email")} icon={Mail} type="email" autoComplete="email" error={errors.email?.message}
              {...register("email", { validate: (value) => emailPattern.test(value.trim()) || t("auth.emailInvalid") })} />
            {failure && <AuthFeedback>{t("auth.requestFailed")}</AuthFeedback>}
            <AuthSubmit pending={isSubmitting}>{t("auth.forgotBtn")}<ArrowRight aria-hidden="true" /></AuthSubmit>
          </fieldset>
        </form>
      )}
      <button type="button" className={cn(authLink, "mt-5")} onClick={() => setAppView("login")}><ArrowLeft aria-hidden="true" className="size-4" />{t("auth.backSignin")}</button>
    </>
  );
}

export function AuthScreen() {
  const t = useT();
  const appView = useUi((state) => state.appView);
  const setAppView = useUi((state) => state.setAppView);

  return (
    <AuthFrame onHome={() => setAppView("landing")}>
      <AuthPanel>
        {appView === "forgot" ? (
          <ForgotPassword />
        ) : (
          <>
            <div role="group" aria-label={t("auth.accessMode")} className="mb-6 grid grid-cols-2 gap-1 rounded-lg border border-[var(--auth-hairline)] bg-[#0c110e] p-1">
              {(["login", "register"] as const).map((view) => (
                <button key={view} type="button" aria-pressed={view === appView} onClick={() => setAppView(view)}
                  className="min-h-9 rounded-md px-2 text-sm font-medium text-[var(--auth-muted)] hover:text-[var(--auth-ink)] aria-pressed:bg-[#29382c] aria-pressed:text-[var(--auth-ink)]">
                  {t(view === "login" ? "auth.tabLogin" : "auth.tabRegister")}
                </button>
              ))}
            </div>
            {appView === "register" ? <Registration /> : <SignIn />}
          </>
        )}
      </AuthPanel>
    </AuthFrame>
  );
}

export function ResetPasswordScreen({ token }: { token: string | null }) {
  const t = useT();
  const [updated, setUpdated] = useState(false);
  const [failure, setFailure] = useState<string>();
  const [invalidLink, setInvalidLink] = useState(!token);
  const { register, handleSubmit, getValues, formState: { errors, isSubmitting } } = useForm<ResetValues>({
    defaultValues: { password: "", confirmation: "" },
  });

  useEffect(() => { useI18n.getState().detect(); }, []);

  async function submit({ password }: ResetValues) {
    if (!token) return;
    setFailure(undefined);
    try {
      await xpApi.auth.reset(token, password);
      setUpdated(true);
    } catch (error) {
      if ((error as ApiError)?.code === "RESET_TOKEN_INVALID_OR_EXPIRED") {
        setInvalidLink(true);
      } else {
        setFailure(t("auth.requestFailed"));
      }
    }
  }

  return (
    <AuthFrame>
      <AuthPanel>
        <AuthHeading title={t("auth.resetTitle")} description={t("auth.resetSubtitle")} />
        {updated ? (
          <AuthFeedback tone="success">{t("auth.resetComplete")}</AuthFeedback>
        ) : invalidLink ? (
          <>
            <AuthFeedback>{t("auth.resetInvalid")}</AuthFeedback>
            <a href="/?auth=forgot" className={cn(authLink, "mt-4")}>{t("auth.forgotBtn")}</a>
          </>
        ) : (
          <form onSubmit={handleSubmit(submit)} noValidate>
            <fieldset disabled={isSubmitting} className="space-y-4">
              <AuthField label={t("auth.password")} icon={LockKeyhole} type="password" autoComplete="new-password" error={errors.password?.message}
                {...register("password", { validate: (value) => value.length >= 8 && new TextEncoder().encode(value).length <= bcryptByteLimit || t("auth.passwordRange") })} />
              <AuthField label={t("auth.confirmPassword")} icon={LockKeyhole} type="password" autoComplete="new-password" error={errors.confirmation?.message}
                {...register("confirmation", { validate: (value) => value === getValues("password") || t("auth.passwordMismatch") })} />
              {failure && <AuthFeedback>{failure}</AuthFeedback>}
              <AuthSubmit pending={isSubmitting}>{t("auth.resetBtn")}</AuthSubmit>
            </fieldset>
          </form>
        )}
        <a href="/?auth=login" className={cn(authLink, "mt-5")}><ArrowLeft aria-hidden="true" className="size-4" />{t("auth.backSignin")}</a>
      </AuthPanel>
    </AuthFrame>
  );
}
