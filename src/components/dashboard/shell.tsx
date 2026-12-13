"use client";

import * as React from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Search, Bell, Menu, X, ChevronDown, Sun, Moon, LogOut, User as UserIcon,
  Settings, CreditCard, Globe, Check, Command, Sparkles, PanelLeftClose,
  PanelLeft, LifeBuoy, ExternalLink, ShieldCheck, Plus,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useAuth } from "@/stores/auth";
import { useUi } from "@/stores/ui";
import { useT } from "@/lib/i18n";
import { merchantNav, adminNav, type NavSection } from "@/config";
import { cn, initials } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  CommandDialog, CommandInput, CommandList, CommandEmpty,
  CommandGroup, CommandItem,
} from "@/components/ui/command";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { LanguageSwitcher } from "@/components/shared/language-switcher";
import { XPayLogo } from "@/components/brand/XPayLogo";
import { XpIAChat, type XpIATopic } from "@/components/shared/xpia-chat";
import { toast } from "sonner";
import { APP_NAME } from "@/config";

function Logo({ compact = false }: { compact?: boolean }) {
  return <XPayLogo variant={compact ? "icon" : "full"} size="sm" />;
}

function WorkspaceSwitcher({ compact }: { compact?: boolean }) {
  const user = useAuth((s) => s.user);
  const t = useT();
  const [workspace] = React.useState(user?.company ?? "XPay Expert");
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className={cn(
            "flex w-full items-center gap-2.5 rounded-lg border border-border/60 bg-card/40 px-2.5 py-2 text-left transition hover:bg-card/70",
            compact && "justify-center"
          )}
        >
          <div className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-gradient-to-br from-primary/80 to-primary/40 text-[11px] font-semibold text-white">
            {workspace?.[0] ?? "N"}
          </div>
          {!compact && (
            <>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-foreground">{workspace}</p>
                <p className="truncate text-[10px] text-muted-foreground">{t("shell.workspace")}</p>
              </div>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            </>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-60">
        <DropdownMenuLabel className="text-xs text-muted-foreground">Workspace</DropdownMenuLabel>
        <DropdownMenuItem disabled>
          <div className="mr-2 grid h-6 w-6 place-items-center rounded bg-primary/20 text-[10px] font-semibold text-primary">X</div>
          {workspace}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function NavList({
  sections,
  active,
  onSelect,
}: {
  sections: NavSection[];
  active: string;
  onSelect: (id: string) => void;
}) {
  const t = useT();
  return (
    <nav className="flex flex-col gap-5 px-3 py-4">
      {sections.map((section) => (
        <div key={section.id}>
          <p className="mb-1.5 px-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70">
            {section.tKey ? t(section.tKey) : section.label}
          </p>
          <div className="flex flex-col gap-0.5">
            {section.items.map((item) => {
              const isActive = active === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onSelect(item.id)}
                  className={cn(
                    "group relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition",
                    isActive
                      ? "bg-primary/12 text-primary"
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                  )}
                >
                  {isActive && (
                    <motion.div
                      layoutId="nav-active"
                      className="absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-primary"
                      transition={{ type: "spring", stiffness: 400, damping: 30 }}
                    />
                  )}
                  <item.icon className={cn("h-4 w-4 shrink-0", isActive && "text-primary")} />
                  <span className="flex-1 text-left font-medium">{item.tKey ? t(item.tKey) : item.label}</span>
                  {item.badge && (
                    <Badge className="h-[18px] min-w-[18px] px-1 text-[10px] font-semibold" variant="default">
                      {item.badge}
                    </Badge>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

function SidebarBody({
  sections,
  active,
  onSelect,
  collapsed,
  mode,
}: {
  sections: NavSection[];
  active: string;
  onSelect: (id: string) => void;
  collapsed?: boolean;
  mode: "merchant" | "admin";
}) {
  const user = useAuth((s) => s.user);
  const setAppView = useUi((s) => s.setAppView);
  const t = useT();
  const isAdminUser =
    user?.role?.toLowerCase() === "admin" ||
    user?.email?.toLowerCase() === "admin@xpay.expert";
  return (
    <div className="flex h-full flex-col">
      <div className={cn("flex h-14 items-center border-b border-border/70 px-4", collapsed && "justify-center px-2")}>
        {collapsed ? <Logo compact /> : <Logo />}
      </div>
      <div className={cn("px-3 pt-3 space-y-2", collapsed && "px-2")}>
        <WorkspaceSwitcher compact={collapsed} />
        {isAdminUser && !collapsed && (
          <div className="grid grid-cols-2 gap-1 rounded-lg border border-border bg-muted/60 p-0.5 text-[11px] font-medium">
            <button
              type="button"
              onClick={() => setAppView("admin")}
              className={cn(
                "flex items-center justify-center gap-1 rounded-md py-1.5 transition",
                mode === "admin"
                  ? "bg-card text-emerald-700 shadow-xs dark:text-lime-400"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <ShieldCheck className="h-3 w-3" />
              Admin
            </button>
            <button
              type="button"
              onClick={() => setAppView("merchant")}
              className={cn(
                "flex items-center justify-center gap-1 rounded-md py-1.5 transition",
                mode === "merchant"
                  ? "bg-card text-emerald-700 shadow-xs dark:text-lime-400"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Merchant
            </button>
          </div>
        )}
      </div>
      <div className="scrollbar-thin flex-1 overflow-y-auto">
        {collapsed ? (
          <div className="flex flex-col items-center gap-1 px-2 py-4">
            {sections.flatMap((s) => s.items).map((item) => {
              const isActive = active === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onSelect(item.id)}
                  title={item.tKey ? t(item.tKey) : item.label}
                  className={cn(
                    "grid h-9 w-9 place-items-center rounded-lg transition",
                    isActive ? "bg-primary/15 text-primary" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                  )}
                >
                  <item.icon className="h-4 w-4" />
                </button>
              );
            })}
          </div>
        ) : (
          <NavList sections={sections} active={active} onSelect={onSelect} />
        )}
      </div>
      {!collapsed && user && (
        <div className="border-t border-border/60 p-3">
          <div className="flex items-center gap-2.5 rounded-lg px-2 py-1.5">
            <Avatar className="h-8 w-8 border border-border/60">
              <AvatarFallback className="bg-gradient-to-br from-primary/80 to-primary/40 text-xs font-semibold text-white">
                {initials(user.name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-foreground">{user.name}</p>
              <p className="truncate text-[10px] text-muted-foreground">{user.email}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const subscribeToHydration = () => () => {};

function TopBar({ onMenu, xpiaTopic, onNavigate }: { onMenu: () => void; xpiaTopic: XpIATopic; onNavigate: (viewId: string) => void }) {
  const { theme, setTheme } = useTheme();
  const user = useAuth((s) => s.user);
  const logout = useAuth((s) => s.logout);
  const setCommandOpen = useUi((s) => s.setCommandOpen);
  const setNotificationsOpen = useUi((s) => s.setNotificationsOpen);
  const toggleSidebar = useUi((s) => s.toggleSidebar);
  const t = useT();
  const mounted = React.useSyncExternalStore(subscribeToHydration, () => true, () => false);

  return (
    <header className="safe-top sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border/60 bg-background/80 px-3 backdrop-blur-xl sm:px-5">
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={onMenu} aria-label={t("nav.toggleMenu")}>
        <Menu className="h-5 w-5" />
      </Button>
      <Button variant="ghost" size="icon" className="hidden lg:inline-flex" onClick={toggleSidebar} aria-label="Toggle sidebar">
        <PanelLeft className="h-[18px] w-[18px]" />
      </Button>

      <button
        onClick={() => setCommandOpen(true)}
        className="group flex h-9 flex-1 items-center gap-2 rounded-lg border border-border/60 bg-card/40 px-3 text-sm text-muted-foreground transition hover:bg-card/70 sm:max-w-md"
      >
        <Search className="h-4 w-4" />
        <span className="flex-1 text-left">{t("common.search")}</span>
        <kbd className="hidden items-center gap-0.5 rounded border border-border/60 bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] sm:flex">
          <Command className="h-2.5 w-2.5" />K
        </kbd>
      </button>

      <div className="ml-auto flex items-center gap-1">
        <Button variant="ghost" size="sm" className="hidden h-9 px-2 sm:flex" onClick={() => toast.info(t("shell.liveMode"), { description: t("shell.liveModeDesc") })}>
          <span className="flex items-center gap-1 rounded-md bg-emerald-500/12 px-2 py-0.5 text-[11px] font-semibold text-emerald-400">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" /> {t("common.live")}
          </span>
        </Button>
        <XpIAChat topic={xpiaTopic} trigger={
          <Button variant="ghost" size="icon" aria-label="XpIA">
            <Sparkles className="h-[18px] w-[18px] text-primary" />
          </Button>
        } />
        <LanguageSwitcher />
        <Button variant="ghost" size="icon" onClick={() => setNotificationsOpen(true)} aria-label={t("shell.notifications")}>
          <Bell className="h-[18px] w-[18px]" />
          <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-primary" />
        </Button>
        {mounted && (
          <Button variant="ghost" size="icon" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label="Toggle theme">
            {theme === "dark" ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
          </Button>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="ml-1 flex items-center gap-2 rounded-lg p-0.5 transition hover:bg-muted/60" aria-label="Profile menu">
              <Avatar className="h-8 w-8 border border-border/60">
                <AvatarFallback className="bg-gradient-to-br from-primary/80 to-primary/40 text-xs font-semibold text-white">
                  {user ? initials(user.name) : "U"}
                </AvatarFallback>
              </Avatar>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <div className="flex flex-col">
                <span className="text-sm font-medium">{user?.name}</span>
                <span className="text-xs font-normal text-muted-foreground">{user?.email}</span>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => onNavigate("settings")}><UserIcon className="mr-2 h-4 w-4" /> {t("shell.profile")}</DropdownMenuItem>
            <DropdownMenuItem onClick={() => onNavigate("settings")}><Settings className="mr-2 h-4 w-4" /> {t("nav.settings")}</DropdownMenuItem>
            <DropdownMenuItem onClick={() => onNavigate("finance-payouts")}><CreditCard className="mr-2 h-4 w-4" /> {t("shell.billing")}</DropdownMenuItem>
            <DropdownMenuItem onClick={() => onNavigate("settings")}><ShieldCheck className="mr-2 h-4 w-4" /> {t("shell.security")}</DropdownMenuItem>
            <DropdownMenuItem onClick={() => onNavigate("support")}><LifeBuoy className="mr-2 h-4 w-4" /> {t("nav.support")}</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-rose-400 focus:text-rose-400" onClick={() => { logout(); toast.success(t("shell.signedOut")); }}>
              <LogOut className="mr-2 h-4 w-4" /> {t("shell.signout")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

function CommandPalette({
  items,
  active,
  onSelect,
}: {
  items: NavSection[];
  active: string;
  onSelect: (id: string) => void;
}) {
  const commandOpen = useUi((s) => s.commandOpen);
  const setCommandOpen = useUi((s) => s.setCommandOpen);
  const t = useT();
  React.useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setCommandOpen(true);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [setCommandOpen]);

  return (
    <CommandDialog open={commandOpen} onOpenChange={setCommandOpen}>
      <CommandInput placeholder={t("cmd.placeholder")} />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>
        {items.map((section) => (
          <CommandGroup key={section.id} heading={section.tKey ? t(section.tKey) : section.label}>
            {section.items.map((item) => (
              <CommandItem
                key={item.id}
                onSelect={() => { onSelect(item.id); setCommandOpen(false); }}
                className={cn(active === item.id && "bg-primary/10")}
              >
                <item.icon className="mr-2 h-4 w-4" />
                {item.tKey ? t(item.tKey) : item.label}
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
        <CommandGroup heading={t("cmd.quickActions")}>
          <CommandItem onSelect={() => { onSelect("payments"); setCommandOpen(false); }}>
            <ExternalLink className="mr-2 h-4 w-4" /> {t("nav.payments")}
          </CommandItem>
          <CommandItem onSelect={() => { onSelect("payment-links"); setCommandOpen(false); }}>
            <Plus className="mr-2 h-4 w-4" /> {t("cmd.createLink")}
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}

function NotificationsPanel() {
  const notificationsOpen = useUi((s) => s.notificationsOpen);
  const setNotificationsOpen = useUi((s) => s.setNotificationsOpen);
  const t = useT();
  return (
    <Sheet open={notificationsOpen} onOpenChange={setNotificationsOpen}>
      <SheetContent className="w-full border-border/60 bg-background/95 sm:max-w-md">
        <SheetTitle className="sr-only">Notifications</SheetTitle>
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-border/60 px-5 py-4">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4" />
              <h3 className="text-sm font-semibold">{t("shell.notifications")}</h3>
            </div>
            <Button variant="ghost" size="icon" onClick={() => setNotificationsOpen(false)}>
              <X className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <div className="grid h-10 w-10 place-items-center rounded-lg border border-border bg-muted/50 text-muted-foreground">
              <Bell className="h-4 w-4" />
            </div>
            <p className="mt-3 text-sm font-medium text-foreground">Sem notificações pendentes</p>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
              Alertas operacionais de pagamentos, liquidações e webhooks aparecerão aqui assim que ocorrerem na sua conta.
            </p>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function getXpIATopic(mode: "merchant" | "admin", view: string): XpIATopic {
  if (mode === "admin" || view === "wallets" || view.startsWith("finance-")) return "operations";
  if (["developers", "api-keys", "webhooks"].includes(view)) return "integration";
  if (["payments", "payment-links", "payment-methods"].includes(view)) return "payments";
  return "onboarding";
}

export function DashboardShell({
  mode,
  children,
}: {
  mode: "merchant" | "admin";
  children: React.ReactNode;
}) {
  const { sidebarCollapsed, sidebarOpen, setSidebarOpen } = useUi();
  const { user } = useAuth();
  const sections = mode === "merchant" ? merchantNav : adminNav;
  const { activeMerchantView, activeAdminView, setMerchantView, setAdminView } = useUi();
  const active = mode === "merchant" ? activeMerchantView : activeAdminView;
  const select = mode === "merchant" ? setMerchantView : setAdminView;

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 border-r border-border/60 bg-sidebar/50 backdrop-blur-xl transition-[width] duration-200 lg:block",
          sidebarCollapsed ? "w-16" : "w-64"
        )}
      >
        <SidebarBody
          sections={sections}
          active={active}
          onSelect={select}
          collapsed={sidebarCollapsed}
          mode={mode}
        />
      </aside>

      {/* Mobile sidebar */}
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent side="left" className="w-72 border-border/60 bg-sidebar p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SidebarBody sections={sections} active={active} onSelect={select} mode={mode} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onMenu={() => setSidebarOpen(true)} xpiaTopic={getXpIATopic(mode, active)} onNavigate={(v) => select(v as never)} />
        <main className="scrollbar-thin flex-1 overflow-y-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={active}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.25 }}
              className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8"
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <CommandPalette items={sections} active={active} onSelect={select} />
      <NotificationsPanel />
    </div>
  );
}
