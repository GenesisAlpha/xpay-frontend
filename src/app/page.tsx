"use client";

import * as React from "react";
import { useAuth } from "@/stores/auth";
import { useUi } from "@/stores/ui";
import { useI18n } from "@/lib/i18n";
import { DashboardShell } from "@/components/dashboard/shell";
import { MerchantViewRouter, AdminViewRouter } from "@/components/dashboard/view-router";
import { AuthScreen } from "@/components/auth/auth-screen";
import { ForcePasswordChange } from "@/components/auth/force-password-change";
import MerchantOnboarding from "@/components/onboarding/merchant-onboarding";
import { XPayLogo } from "@/components/brand/XPayLogo";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import dynamic from "next/dynamic";

const LandingPage = dynamic(() => import("@/components/landing/landing-page"), { ssr: false, loading: () => <SplashScreen /> });

function SplashScreen() {
  return (
    <div className="grid min-h-screen place-items-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <XPayLogo variant="full" size="lg" />
        <p className="text-sm text-muted-foreground">Loading XPay Expert…</p>
      </div>
    </div>
  );
}

function NetworkErrorScreen({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="grid min-h-screen place-items-center bg-background">
      <div className="flex flex-col items-center gap-4 text-center">
        <XPayLogo variant="full" size="md" />
        <div>
          <h2 className="text-lg font-semibold">Não foi possível validar a sessão</h2>
          <p className="mt-1 text-sm text-muted-foreground">Verifique a sua ligação e tente novamente.</p>
        </div>
        <Button onClick={onRetry} className="gap-2">Tentar novamente</Button>
      </div>
    </div>
  );
}

export default function Home() {
  const isAuthenticated = useAuth((s) => s.authenticated);
  const user = useAuth((s) => s.user);
  const hydrate = useAuth((s) => s.hydrate);
  const hydrated = useAuth((s) => s.hydrated);
  const sessionChecked = useAuth((s) => s.sessionChecked);
  const networkError = useAuth((s) => s.networkError);
  const onboardingPending = useAuth((s) => s.onboardingPending);
  const sessionExpired = useAuth((s) => s.sessionExpired);
  const retrySession = useAuth((s) => s.retrySession);
  const appView = useUi((s) => s.appView);
  const setAppView = useUi((s) => s.setAppView);
  const activeMerchantView = useUi((s) => s.activeMerchantView);
  const activeAdminView = useUi((s) => s.activeAdminView);
  const detectLocale = useI18n((s) => s.detect);

  React.useEffect(() => {
    const entry = new URLSearchParams(window.location.search).get("auth");
    if (entry === "login" || entry === "register" || entry === "forgot") {
      setAppView(entry);
    }
    hydrate();
    detectLocale();
  }, [detectLocale, hydrate, setAppView]);

  React.useEffect(() => {
    if (sessionExpired) {
      toast.info("A sua sessão expirou. Entre novamente.", { id: "session-expired" });
      setAppView("login");
    }
  }, [sessionExpired, setAppView]);

  React.useEffect(() => {
    if (hydrated && sessionChecked && !isAuthenticated && (appView === "merchant" || appView === "admin")) {
      setAppView(sessionExpired ? "login" : "landing");
    }
  }, [hydrated, sessionChecked, isAuthenticated, appView, sessionExpired, setAppView]);

  if (networkError) {
    return <NetworkErrorScreen onRetry={() => retrySession()} />;
  }

  if (!hydrated || (isAuthenticated && !sessionChecked)) {
    return <SplashScreen />;
  }

  if (isAuthenticated && user && sessionChecked) {
    if (user.mustChangePassword) {
      return <ForcePasswordChange />;
    }

    const isAdmin = user.role === "admin";

    if (isAdmin && appView !== "merchant") {
      return (<DashboardShell mode="admin"><AdminViewRouter view={activeAdminView} /></DashboardShell>);
    }

    if (onboardingPending) {
      return <MerchantOnboarding />;
    }

    return (<DashboardShell mode="merchant"><MerchantViewRouter view={activeMerchantView} /></DashboardShell>);
  }

  if (!isAuthenticated && (appView === "merchant" || appView === "admin")) {
    return <SplashScreen />;
  }
  if (appView === "login" || appView === "register" || appView === "forgot") {
    return <AuthScreen />;
  }

  return <LandingPage />;
}
