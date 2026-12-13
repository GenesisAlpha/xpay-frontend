import axios, {
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from "axios";
import type { ApiError, ApiResponse, AuthEnvelope } from "@/types";
import { API_BASE_URL } from "@/config";
import { getMemToken, getMemRefresh, setMemAuth, useAuth } from "@/stores/auth";

/**
 * XPay Expert API client v2.
 * Uses in-memory token cache from auth store (no direct localStorage access).
 * 401 interceptor: single-flight session recovery, no loops.
 */

export const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

// Request interceptor: inject JWT
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getMemToken();
    if (token) config.headers.set("Authorization", `Bearer ${token}`);
    return config;
  },
  (err) => Promise.reject(err)
);

let refreshInFlight: { accessToken: string; promise: Promise<string> } | null = null;

async function renewSession(accessToken: string): Promise<string> {
  const refreshToken = getMemRefresh();
  if (!refreshToken) throw new Error("Missing session token");

  const { data } = await api.post<AuthEnvelope>("auth/refresh", { refreshToken });
  const token = data.data?.token;
  if (!data.success || typeof token !== "string" || !token) {
    throw new Error("Invalid refresh response");
  }
  if (getMemToken() !== accessToken || getMemRefresh() !== refreshToken) {
    throw new Error("Session changed during refresh");
  }

  // v3.1 reissues one JWT, which the next renewal also uses.
  setMemAuth(token, token, useAuth.getState().user);
  useAuth.setState({ accessToken: token, refreshToken: token });
  return token;
}

function refreshSession(accessToken: string): Promise<string> {
  if (refreshInFlight?.accessToken === accessToken) return refreshInFlight.promise;

  const promise = renewSession(accessToken).finally(() => {
    if (refreshInFlight?.promise === promise) refreshInFlight = null;
  });
  refreshInFlight = { accessToken, promise };
  return promise;
}

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    const isAuthRoute = typeof original?.url === "string" &&
      (original.url.includes("auth/login") || original.url.includes("auth/register") ||
       original.url.includes("auth/refresh") || original.url.includes("auth/forgot") ||
       original.url.includes("auth/reset") || original.url.includes("auth/logout"));

    const accessToken = getMemToken();
    if (
      error.response?.status === 401 &&
      original &&
      !original._retry &&
      !isAuthRoute &&
      accessToken &&
      original.headers.get("Authorization") === `Bearer ${accessToken}`
    ) {
      original._retry = true;
      try {
        const token = await refreshSession(accessToken);
        if (getMemToken() === token) return api(original);
      } catch {
        if (getMemToken() === accessToken) {
          useAuth.getState().clearSession({ reason: "session_expired" });
        }
      }
    }
    return Promise.reject(normalizeError(error));
  }
);

function normalizeError(err: unknown): ApiError {
  if (axios.isAxiosError(err)) {
    if (err.code === "ECONNABORTED") return { message: "Request timed out.", code: err.code, status: 0 };
    if (err.code === "ERR_NETWORK") return { message: "Network error — could not reach the API.", code: err.code, status: 0 };
    const data = err.response?.data as { message?: string; error?: { code?: string; message?: string }; code?: string } | undefined;
    return { message: data?.error?.message || data?.message || err.message, code: data?.error?.code || data?.code, status: err.response?.status };
  }
  return { message: "Unexpected error", status: 500 };
}

export async function request<T>(config: AxiosRequestConfig): Promise<T> {
  const res = await api(config);
  return res.data as T;
}

export async function requestData<T>(config: AxiosRequestConfig): Promise<T> {
  const res = await api(config);
  const envelope = res.data as ApiResponse<T>;
  if (envelope && typeof envelope === "object" && "success" in envelope) {
    if (!envelope.success) {
      throw { message: envelope.error?.message || envelope.message || "Request failed.", code: envelope.error?.code, status: res.status } as ApiError;
    }
    return envelope.data as T;
  }
  return res.data as T;
}
