"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AuthSession, RegisterPayload, User, UserRole } from "@/types";
import { auth as authApi } from "@/lib/api/xpApi";
import {
  XP_STORAGE_KEYS,
  clearAuthenticationStorage,
  migrateClientStorage,
  readAuthenticationStorage,
  writeAuthenticationStorage,
} from "@/lib/storage/xp-storage";

export type SessionStatus = "hydrating" | "checking" | "authenticated" | "unauthenticated";
export const XP_ONBOARDING_SESSION_KEY = "XPay Expert:onboarding:new-merchant";

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  authenticated: boolean;
  isLoading: boolean;
  hydrated: boolean;
  sessionChecked: boolean;
  sessionStatus: SessionStatus;
  networkError: boolean;
  rememberSession: boolean;
  onboardingPending: boolean;
  sessionExpired: boolean;
  login: (email: string, password: string, remember?: boolean) => Promise<User>;
  register: (data: RegisterPayload) => Promise<User>;
  logout: (opts?: { preservePreferences?: boolean; reason?: string }) => void;
  clearSession: (opts?: { preservePreferences?: boolean; reason?: string }) => void;
  hydrate: () => void;
  retrySession: () => void;
  hasRole: (...roles: UserRole[]) => boolean;
  completePasswordChange: (session: AuthSession) => void;
  completeOnboarding: () => void;
}

let _memToken: string | null = null;
let _memRefresh: string | null = null;
let _memUser: unknown = null;

export function getMemToken() { return _memToken; }
export function getMemRefresh() { return _memRefresh; }
export function getMemUser() { return _memUser; }
export function setMemAuth(token: string | null, refresh: string | null, user: unknown) {
  _memToken = token; _memRefresh = refresh; _memUser = user;
}

function persistOnboarding(pending: boolean) {
  if (typeof window === "undefined") return;
  try {
    if (pending) sessionStorage.setItem(XP_ONBOARDING_SESSION_KEY, "1");
    else sessionStorage.removeItem(XP_ONBOARDING_SESSION_KEY);
  } catch {}
}

function readOnboarding(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return sessionStorage.getItem(XP_ONBOARDING_SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

export const useAuth = create<AuthState>()(
  persist(
    (set, get) => {
      migrateClientStorage();
      const persisted = readAuthenticationStorage();
      let hydrationAttempt = 0;
      if (typeof window !== "undefined") {
        try {
          const raw = persisted.value;
          if (raw) {
            const parsed = JSON.parse(raw);
            const state = parsed?.state ?? parsed;
            if (state?.accessToken) { _memToken = state.accessToken; _memRefresh = state.refreshToken; _memUser = state.user; }
          }
        } catch { /* ignore */ }
      }

      return {
        user: null,
        accessToken: null,
        refreshToken: null,
        authenticated: false,
        isLoading: false,
        hydrated: false,
        sessionChecked: false,
        sessionStatus: "hydrating",
        networkError: false,
        rememberSession: persisted.persistent,
        onboardingPending: false,
        sessionExpired: false,

        login: async (email, password, remember = false) => {
          hydrationAttempt++;
          set({ isLoading: true });
          try {
            const session: AuthSession = await authApi.login(email, password, remember);
            persistOnboarding(false);
            _memToken = session.accessToken; _memRefresh = session.refreshToken; _memUser = session.user;
            set({ user: session.user, accessToken: session.accessToken, refreshToken: session.refreshToken, authenticated: true, isLoading: false, hydrated: true, sessionChecked: true, sessionStatus: "authenticated", networkError: false, rememberSession: remember, onboardingPending: false, sessionExpired: false });
            return session.user;
          } catch (e) { set({ isLoading: false }); throw e; }
        },

        register: async (data) => {
          hydrationAttempt++;
          set({ isLoading: true });
          try {
            const session: AuthSession = await authApi.register(data);
            persistOnboarding(true);
            _memToken = session.accessToken; _memRefresh = session.refreshToken; _memUser = session.user;
            set({ user: session.user, accessToken: session.accessToken, refreshToken: session.refreshToken, authenticated: true, isLoading: false, hydrated: true, sessionChecked: true, sessionStatus: "authenticated", networkError: false, rememberSession: false, onboardingPending: true, sessionExpired: false });
            return session.user;
          } catch (e) { set({ isLoading: false }); throw e; }
        },

        logout: () => {
          authApi.logout().catch(() => {});
          get().clearSession();
        },

        clearSession: (options) => {
          hydrationAttempt++;
          clearAuthenticationStorage();
          persistOnboarding(false);
          _memToken = null; _memRefresh = null; _memUser = null;
          set({ user: null, accessToken: null, refreshToken: null, authenticated: false, isLoading: false, hydrated: true, sessionChecked: true, sessionStatus: "unauthenticated", networkError: false, onboardingPending: false, sessionExpired: options?.reason === "session_expired" });
        },

        hydrate: () => {
          const attempt = ++hydrationAttempt;
          const token = _memToken;
          const user = _memUser as User | null;
          if (token && user) {
            set({ user, accessToken: token, refreshToken: _memRefresh, authenticated: true, hydrated: true, sessionStatus: "checking", sessionChecked: false, onboardingPending: readOnboarding() });
            authApi.me()
              .then((meUser) => {
                if (attempt !== hydrationAttempt) return;
                _memUser = meUser;
                set({ user: meUser, authenticated: true, sessionChecked: true, sessionStatus: "authenticated", networkError: false, sessionExpired: false });
              })
              .catch((error: unknown) => {
                if (attempt !== hydrationAttempt) return;
                const status = (error as { status?: number })?.status;
                if (status === 401 || status === 403) {
                  get().clearSession({ reason: "session_expired" });
                } else {
                  set({ sessionChecked: true, sessionStatus: "unauthenticated", networkError: true });
                }
              });
          } else {
            set({ user: null, accessToken: null, refreshToken: null, authenticated: false, hydrated: true, sessionChecked: true, sessionStatus: "unauthenticated", networkError: false });
          }
        },

        retrySession: () => {
          set({ sessionStatus: "checking", sessionChecked: false, networkError: false });
          get().hydrate();
        },

        hasRole: (...roles) => {
          const u = get().user;
          return !!u && roles.includes(u.role);
        },

        completePasswordChange: (session) => {
          if (session.user.id !== get().user?.id) return;
          setMemAuth(session.accessToken, session.refreshToken, session.user);
          set({ user: session.user, accessToken: session.accessToken, refreshToken: session.refreshToken });
        },

        completeOnboarding: () => {
          persistOnboarding(false);
          set({ onboardingPending: false });
        },
      };
    },
    {
      name: XP_STORAGE_KEYS.auth,
      version: 2,
      storage: {
        getItem: () => {
          const { value, persistent } = readAuthenticationStorage();
          if (!value) return null;
          try {
            const parsed = JSON.parse(value);
            return { ...parsed, state: { ...parsed.state, rememberSession: persistent } };
          } catch {
            return null;
          }
        },
        setItem: (_name, value) => {
          if (value.state.accessToken) writeAuthenticationStorage(JSON.stringify(value), Boolean(value.state.rememberSession));
        },
        removeItem: () => clearAuthenticationStorage(),
      },
      partialize: (s) => ({
        accessToken: s.accessToken,
        refreshToken: s.refreshToken,
        user: s.user,
        authenticated: s.authenticated,
        rememberSession: s.rememberSession,
      }),
      migrate: (persistedState: unknown, version: number) => {
        if (version < 2) {
          return { accessToken: null, refreshToken: null, user: null, authenticated: false };
        }
        return persistedState as Partial<AuthState>;
      },
    }
  )
);
