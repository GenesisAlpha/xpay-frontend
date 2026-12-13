"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { ArrowRight, LockKeyhole, LogOut } from "lucide-react";
import { useAuth } from "@/stores/auth";
import { useUi } from "@/stores/ui";
import { auth as authApi } from "@/lib/api/xpApi";
import { useT } from "@/lib/i18n";
import type { ApiError } from "@/types";
import { AuthFrame } from "./auth-frame";
import { AuthFeedback, AuthField, AuthHeading, AuthPanel, AuthSubmit, authLink } from "./auth-form-controls";

type PasswordChangeValues = { currentPassword: string; newPassword: string; confirmation: string };

export function ForcePasswordChange() {
  const t = useT();
  const logout = useAuth((state) => state.logout);
  const completePasswordChange = useAuth((state) => state.completePasswordChange);
  const setAppView = useUi((state) => state.setAppView);
  const [failure, setFailure] = useState<string>();
  const { register, handleSubmit, getValues, formState: { errors, isSubmitting } } = useForm<PasswordChangeValues>({
    defaultValues: { currentPassword: "", newPassword: "", confirmation: "" },
  });

  async function submit({ currentPassword, newPassword }: PasswordChangeValues) {
    setFailure(undefined);
    try {
      const session = await authApi.changePassword(currentPassword, newPassword);
      completePasswordChange(session);
    } catch (error) {
      setFailure(t((error as ApiError)?.code === "INVALID_CURRENT_PASSWORD" ? "auth.invalidCurrentPassword" : "auth.requestFailed"));
    }
  }

  return (
    <AuthFrame>
      <AuthPanel>
        <AuthHeading title={t("auth.resetTitle")} description={t("auth.changeDescription")} />
        <p id="first-password-policy" className="mb-4 rounded-lg border border-[var(--auth-hairline)] bg-[#0d130f] p-3 text-sm text-[var(--auth-muted)]">{t("auth.changePolicy")}</p>
        <form onSubmit={handleSubmit(submit)} noValidate>
          <fieldset disabled={isSubmitting} className="space-y-4">
            <AuthField label={t("auth.temporaryPassword")} icon={LockKeyhole} type="password" autoComplete="current-password" error={errors.currentPassword?.message}
              {...register("currentPassword", { required: t("auth.passwordRequired") })} />
            <AuthField label={t("auth.newPassword")} icon={LockKeyhole} type="password" autoComplete="new-password" error={errors.newPassword?.message} aria-describedby="first-password-policy"
              {...register("newPassword", {
                validate: (password) => {
                  if (password === getValues("currentPassword")) return t("auth.differentPassword");
                  const valid = password.length >= 12 && new TextEncoder().encode(password).length <= 72
                    && /[A-Z]/.test(password) && /[a-z]/.test(password) && /\d/.test(password) && /[^A-Za-z0-9]/.test(password);
                  return valid || t("auth.changePolicy");
                },
              })} />
            <AuthField label={t("auth.confirmPassword")} icon={LockKeyhole} type="password" autoComplete="new-password" error={errors.confirmation?.message}
              {...register("confirmation", { validate: (value) => value === getValues("newPassword") || t("auth.passwordMismatch") })} />
            {failure && <AuthFeedback>{failure}</AuthFeedback>}
            <AuthSubmit pending={isSubmitting}>{t("auth.resetBtn")}<ArrowRight aria-hidden="true" /></AuthSubmit>
          </fieldset>
        </form>
        <button type="button" className={`${authLink} mt-5`} onClick={() => { logout(); setAppView("login"); }}>
          <LogOut aria-hidden="true" className="size-4" />{t("auth.signOut")}
        </button>
      </AuthPanel>
    </AuthFrame>
  );
}

export default ForcePasswordChange;
