"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ChevronRight, Command, LifeBuoy, LogOut, Menu, Moon, PanelLeft,
  Search, Settings, ShieldCheck, Sparkles, Sun, Store,
} from "lucide-react";
import { useTheme } from "next-themes";

import { XPayLogo } from "@/components/brand/XPayLogo";
import { LanguageSwitcher } from "@/components/shared/language-switcher";
import { XpIAChat, type XpIATopic } from "@/components/shared/xpia-chat";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from "@/components/ui/command";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { adminNav, merchantNav, type NavItem, type NavSection } from "@/config";
import { useT } from "@/lib/i18n";
import { cn, initials } from "@/lib/utils";
import { useAuth } from "@/stores/auth";
import { useUi } from "@/stores/ui";

type Mode = "admin" | "merchant";

function useNavLabel() {
  const t = useT();
  return (item: NavItem | NavSection) => item.tKey ? t(item.tKey) : item.label;
}

function SidebarBody({ sections, active, onSelect, collapsed = false, mode }: {
  sections: NavSection[];
  active: string;
  onSelect: (id: string) => void;
  collapsed?: boolean;
  mode: Mode;
}) {
  const user = useAuth((state) => state.user);
  const setAppView = useUi((state) => state.setAppView);
  const t = useT();
  const label = useNavLabel();
  const workspace = user?.company || user?.name || "XPay.Expert";
  const isAdmin = user?.role?.toLowerCase() === "admin";

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className={cn("flex h-[4.5rem] shrink-0 items-center border-b border-(--xpay-gold)/20 px-4", collapsed && "justify-center px-2")}>
        <XPayLogo variant={collapsed ? "icon" : "full"} size="sm" />
      </div>
      {!collapsed && (
        <div className="space-y-3 px-3 pt-4">
          <div className="flex min-w-0 items-center gap-2.5 rounded-lg border bg-card px-2.5 py-2">
            <div className="grid size-8 shrink-0 place-items-center rounded-md border border-(--xpay-gold)/25 bg-(--xpay-gold)/8 text-(--chart-2)">
              <Store className="size-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">{t("shell.workspace")}</p>
              <p className="truncate text-sm font-medium">{workspace}</p>
            </div>
          </div>
          {isAdmin && (
            <div className="grid grid-cols-2 gap-1 rounded-md border bg-muted/40 p-1 text-xs font-medium">
              <ModeButton selected={mode === "admin"} onClick={() => setAppView("admin")}>Admin</ModeButton>
              <ModeButton selected={mode === "merchant"} onClick={() => setAppView("merchant")}>Merchant</ModeButton>
            </div>
          )}
        </div>
      )}
      <nav aria-label={mode === "admin" ? "Admin" : "Merchant"} className={cn("scrollbar-thin flex-1 space-y-5 overflow-y-auto px-3 py-4", collapsed && "space-y-3 px-2")}>
        {sections.map((section) => (
          <div key={section.id} className="space-y-1">
            {!collapsed && <p className="px-2 pb-1 text-[11px] font-semibold tracking-wide text-muted-foreground">{label(section)}</p>}
            {section.items.map((item) => {
              const selected = active === item.id;
              return (
                <button
                  type="button"
                  key={item.id}
                  aria-current={selected ? "page" : undefined}
                  aria-label={collapsed ? label(item) : undefined}
                  title={collapsed ? label(item) : undefined}
                  onClick={() => onSelect(item.id)}
                  className={cn(
                    "relative flex min-h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                    selected ? "bg-primary/12 font-semibold text-primary" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                    collapsed && "justify-center px-0"
                  )}
                >
                  {selected && <span aria-hidden="true" className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-primary" />}
                  <item.icon className="size-4 shrink-0" aria-hidden="true" />
                  {!collapsed && <span className="text-left">{label(item)}</span>}
                </button>
              );
            })}
          </div>
        ))}
      </nav>
      {!collapsed && user && (
        <div className="flex min-w-0 items-center gap-2.5 border-t p-3">
          <Avatar className="size-8 border">
            <AvatarFallback className="bg-primary/15 text-xs font-semibold text-primary">{initials(user.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold">{user.name}</p>
            <p className="truncate text-[11px] text-muted-foreground">{user.email}</p>
          </div>
        </div>
      )}
    </div>
  );
}

function ModeButton({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={selected} onClick={onClick} className={cn(
      "rounded px-2 py-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-ring",
      selected ? "bg-card text-primary shadow-xs" : "text-muted-foreground hover:text-foreground"
    )}>{children}</button>
  );
}

const subscribeToHydration = () => () => {};

function TopBar({ onMenu, xpiaTopic, onNavigate, mode, current, section }: {
  onMenu: () => void;
  xpiaTopic: XpIATopic;
  onNavigate: (viewId: string) => void;
  mode: Mode;
  current: string;
  section?: string;
}) {
  const { resolvedTheme, setTheme } = useTheme();
  const user = useAuth((state) => state.user);
  const logout = useAuth((state) => state.logout);
  const setCommandOpen = useUi((state) => state.setCommandOpen);
  const collapsed = useUi((state) => state.sidebarCollapsed);
  const toggleSidebar = useUi((state) => state.toggleSidebar);
  const t = useT();
  const mounted = React.useSyncExternalStore(subscribeToHydration, () => true, () => false);

  return (
    <header className="safe-top z-30 flex min-h-16 shrink-0 items-center gap-1.5 border-b bg-background px-3 sm:gap-3 sm:px-6">
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={onMenu} aria-label={t("nav.toggleMenu")}>
        <Menu aria-hidden="true" className="size-5" />
      </Button>
      <Button variant="ghost" size="icon" className="hidden lg:inline-flex" onClick={toggleSidebar} aria-label="Toggle sidebar" aria-pressed={!collapsed}>
        <PanelLeft aria-hidden="true" className="size-[18px]" />
      </Button>
      <div className="flex min-w-0 flex-1 items-center gap-2 text-sm">
        {section && <span className="hidden truncate font-medium text-muted-foreground md:inline">{section}</span>}
        {section && <ChevronRight aria-hidden="true" className="hidden size-3 shrink-0 text-muted-foreground md:block" />}
        <span className="truncate font-semibold">{current}</span>
      </div>
      <Button type="button" variant="outline" size="sm" aria-label={t("common.search")} onClick={() => setCommandOpen(true)} className="size-9 px-0 sm:h-9 sm:w-auto sm:px-3">
        <Search aria-hidden="true" className="size-4" />
        <span className="hidden sm:inline">{t("common.search")}</span>
        <kbd className="hidden items-center gap-0.5 rounded border bg-muted/50 px-1 font-mono text-[10px] text-muted-foreground xl:flex">
          <Command aria-hidden="true" className="size-2.5" />K
        </kbd>
      </Button>
      <XpIAChat topic={xpiaTopic} trigger={
        <Button variant="ghost" size="icon" aria-label="XpIA">
          <Sparkles aria-hidden="true" className="size-[18px] text-primary" />
        </Button>
      } />
      <LanguageSwitcher />
      {mounted && (
        <Button variant="ghost" size="icon" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")} aria-label="Toggle theme">
          {resolvedTheme === "dark" ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
        </Button>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="rounded-md p-0.5 transition-colors hover:bg-muted/60 focus-visible:outline-2 focus-visible:outline-ring" aria-label="Profile menu">
            <Avatar className="size-8 border">
              <AvatarFallback className="bg-primary/15 text-xs font-semibold text-primary">{user ? initials(user.name) : "U"}</AvatarFallback>
            </Avatar>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel>
            <p className="truncate text-sm font-medium">{user?.name}</p>
            <p className="truncate text-xs font-normal text-muted-foreground">{user?.email}</p>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {mode === "merchant" && (
            <DropdownMenuItem onClick={() => onNavigate("settings")}>
              <Settings /> {t("nav.settings")}
            </DropdownMenuItem>
          )}
          {mode === "merchant" ? (
            <DropdownMenuItem onClick={() => onNavigate("support")}><LifeBuoy /> {t("nav.support")}</DropdownMenuItem>
          ) : (
            <DropdownMenuItem asChild><Link href="/support"><LifeBuoy /> {t("nav.support")}</Link></DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={() => logout()}><LogOut /> {t("shell.signout")}</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}

function CommandPalette({ items, active, onSelect }: { items: NavSection[]; active: string; onSelect: (id: string) => void }) {
  const commandOpen = useUi((state) => state.commandOpen);
  const setCommandOpen = useUi((state) => state.setCommandOpen);
  const t = useT();
  const label = useNavLabel();

  React.useEffect(() => {
    const handleKeyboard = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeyboard);
    return () => window.removeEventListener("keydown", handleKeyboard);
  }, [setCommandOpen]);

  return (
    <CommandDialog open={commandOpen} onOpenChange={setCommandOpen}>
      <CommandInput placeholder={t("cmd.placeholder")} />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>
        {items.map((section) => (
          <CommandGroup key={section.id} heading={label(section)}>
            {section.items.map((item) => (
              <CommandItem
                key={item.id}
                onSelect={() => { onSelect(item.id); setCommandOpen(false); }}
                className={cn(active === item.id && "bg-primary/10")}
              >
                <item.icon aria-hidden="true" />
                {label(item)}
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
      </CommandList>
    </CommandDialog>
  );
}

function getXpIATopic(mode: Mode, view: string): XpIATopic {
  if (mode === "admin" || view === "wallets" || view.startsWith("finance-")) return "operations";
  if (["developers", "api-keys", "webhooks", "routing-preview"].includes(view)) return "integration";
  if (["payments", "payment-links", "payment-methods"].includes(view)) return "payments";
  return "onboarding";
}

export function DashboardShell({ mode, children }: { mode: Mode; children: React.ReactNode }) {
  const { sidebarCollapsed, sidebarOpen, setSidebarOpen } = useUi();
  const { activeMerchantView, activeAdminView, setMerchantView, setAdminView } = useUi();
  const active = mode === "merchant" ? activeMerchantView : activeAdminView;
  const select = mode === "merchant" ? setMerchantView : setAdminView;
  const sections = mode === "merchant" ? merchantNav : adminNav;
  const section = sections.find((group) => group.items.some((item) => item.id === active));
  const page = section?.items.find((item) => item.id === active);
  const label = useNavLabel();
  const reduceMotion = useReducedMotion();

  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      <aside className={cn(
        "hidden shrink-0 border-r bg-sidebar lg:block",
        sidebarCollapsed ? "w-16" : "w-64"
      )}>
        <SidebarBody sections={sections} active={active} onSelect={select} collapsed={sidebarCollapsed} mode={mode} />
      </aside>
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent side="left" className="w-72 bg-sidebar p-0">
          <SheetTitle className="sr-only">{mode === "admin" ? "Admin" : "Merchant"} navigation</SheetTitle>
          <SidebarBody sections={sections} active={active} onSelect={select} mode={mode} />
        </SheetContent>
      </Sheet>
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onMenu={() => setSidebarOpen(true)} xpiaTopic={getXpIATopic(mode, active)} onNavigate={select}
          mode={mode} current={page ? label(page) : "Command Center"} section={section ? label(section) : undefined} />
        <main className="scrollbar-thin flex-1 overflow-y-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={active}
              initial={reduceMotion ? false : { opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.16 }}
              className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8"
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
      <CommandPalette items={sections} active={active} onSelect={select} />
    </div>
  );
}
