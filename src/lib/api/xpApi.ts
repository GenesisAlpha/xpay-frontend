import { request, requestData } from "./client";
import type {
  AdminMerchant,
  AnalyticsOverview,
  ApiKey,
  AuthEnvelope,
  AuthSession,
  CurrencyCode,
  Customer,
  FinanceOverview,
  FinanceReleasesResponse,
  FinanceStoresResponse,
  FxQuote,
  PayoutConfirmationPreview,
  PayoutConfirmationResult,
  PayoutFundingOption,
  PayoutFundingOptionsResponse,
  PayoutManagerVerificationPayload,
  PayoutRequest,
  PayoutRequestsResponse,
  PayoutStatementsResponse,
  CreatePayoutRequestPayload,
  UpdatePayoutRequestPayload,
  MerchantProfile,
  Invoice,
  KycReview,
  Paginated,
  Product,
  RiskProfile,
  Store,
  SystemHealth,
  Transaction,
  TreasuryOverview,
  User,
  Wallet,
  WalletMovement,
  WalletsResponse,
  Webhook,
  DataTableFilters,
  RegisterPayload,
  Subscription,
} from "@/types";

/**
 * XPay Expert API surface — aligned with API Contract v3.1.
 *
 * Base URL: from NEXT_PUBLIC_API_URL (see src/config/index.ts)
 * Routes are RELATIVE (no leading slash).
 *
 * Envelope:
 *   Success: { success: true, data: T, meta?: {} }
 *   Error:   { success: false, error: { code, message } }
 *
 * Auth envelope (login only):
 *   { success: true, data: { token: "JWT", merchant: { id, name, email } } }
 *
 * requestData<T>() unwraps the standard envelope and returns `.data`.
 */

// ---- Auth ----

type AuthMerchant = AuthEnvelope["data"]["merchant"];

function normalizeUserRole(role?: string): "admin" | "merchant" {
  const value = role?.trim().toLowerCase();
  if (value === "admin" || value === "superadmin" || value === "super_admin") {
    return "admin";
  }
  return "merchant";
}

function mapMerchantToUser(merchant: AuthMerchant, fallbackEmail = ""): User {
  return {
    ...merchant,
    email: merchant.email || fallbackEmail,
    role: normalizeUserRole(merchant.role),
    merchantId: merchant.id,
    mustChangePassword: Boolean(merchant.mustChangePassword),
  };
}

function mapEnvelopeToSession(envelope: AuthEnvelope, email = ""): AuthSession {
  if (!envelope.success || !envelope.data) {
    throw {
      message: envelope.error?.message || "Authentication failed.",
      code: envelope.error?.code,
      status: 401,
    };
  }
  const { token, merchant } = envelope.data;
  return {
    accessToken: token,
    refreshToken: token, // v3.1 doesn't issue a separate refresh token yet
    expiresAt: Date.now() + 1000 * 60 * 60 * 8,
    user: mapMerchantToUser(merchant, email),
  };
}

export const auth = {
  /** POST auth/login — v3.1: { token, merchant: { id, name, email, role? } } */
  login: async (email: string, password: string, remember = false): Promise<AuthSession> => {
    const envelope = await request<AuthEnvelope>({
      url: "auth/login",
      method: "POST",
      data: { email, password, remember },
    });
    return mapEnvelopeToSession(envelope, email);
  },
  /** POST auth/register */
  register: async (data: RegisterPayload): Promise<AuthSession> => {
    const envelope = await request<AuthEnvelope>({
      url: "auth/register",
      method: "POST",
      data,
    });
    return mapEnvelopeToSession(envelope, data.email);
  },
  forgot: (email: string) =>
    request<{ success: boolean; message?: string }>({ url: "auth/forgot", method: "POST", data: { email } }),
  reset: (token: string, password: string) =>
    request<{ success: boolean; message?: string }>({ url: "auth/reset", method: "POST", data: { token, password } }),
  me: async (): Promise<User> => {
    const payload = await requestData<AuthMerchant | { merchant: AuthMerchant }>({ url: "auth/me", method: "GET" });
    return mapMerchantToUser("merchant" in payload ? payload.merchant : payload);
  },
  changePassword: async (currentPassword: string, newPassword: string): Promise<AuthSession> => {
    const envelope = await request<AuthEnvelope>({
      url: "auth/change-password",
      method: "POST",
      data: { currentPassword, newPassword },
    });
    return mapEnvelopeToSession(envelope);
  },
  logout: () =>
    request<{ success: boolean }>({ url: "auth/logout", method: "POST" }).catch(() => {}),
};

// ---- Analytics (v3.1: GET /analytics/overview) ----
export const analytics = {
  /** GET analytics/overview — returns { wallet, transactions, recentTransactions } */
  overview: (currency?: string) => requestData<AnalyticsOverview>({
    url: "analytics/overview",
    method: "GET",
    params: currency ? { currency } : undefined,
  }),
};

// ---- Transactions (v3.1: GET /transactions with ?page&limit&status&gateway&currency&reference) ----
export const transactions = {
  /** GET transactions — paginated, supports page, limit, status, gateway, currency, reference */
  list: (filters: DataTableFilters = {}) => {
    // Map frontend filters to v3.1 query params
    const params: Record<string, unknown> = {};
    if (filters.page) params.page = filters.page;
    if (filters.limit) params.limit = filters.limit;
    else if (filters.pageSize) params.limit = filters.pageSize;
    if (filters.status && filters.status !== "all") params.status = filters.status;
    if (filters.gateway && filters.gateway !== "all") params.gateway = filters.gateway;
    if (filters.currency && filters.currency !== "all") params.currency = filters.currency;
    if (filters.reference) params.reference = filters.reference;
    else if (filters.search) params.reference = filters.search;
    return requestData<Paginated<Transaction>>({ url: "transactions", method: "GET", params });
  },
  /** GET transactions/stats — aggregate stats */
  stats: () =>
    requestData<{
      total: number;
      approved: number;
      failed: number;
      pending: number;
      successRate: number;
      volume: number;
    }>({ url: "transactions/stats", method: "GET" }),
  /** GET transactions/:id */
  detail: (id: string) =>
    requestData<Transaction>({ url: `transactions/${id}`, method: "GET" }),
};

// ---- Wallets (v3.1: GET /wallets returns { wallets[], summary }) ----
export const wallets = {
  /** GET wallets — returns { wallets: Wallet[], summary: WalletSummary } */
  list: () => requestData<WalletsResponse>({ url: "wallets", method: "GET" }),
  /** GET wallets/movements — returns WalletMovement[] */
  movements: (walletId?: string) =>
    requestData<WalletMovement[]>({ url: "wallets/movements", method: "GET", params: { walletId } }),
  /** POST wallets/swap */
  swap: (from: CurrencyCode, to: CurrencyCode, amount: number) =>
    requestData<{ ok: boolean; rate: number }>({ url: "wallets/swap", method: "POST", data: { from, to, amount } }),
  /** POST wallets/deposit */
  deposit: (currency: CurrencyCode, amount: number, method: string) =>
    requestData<{ ok: boolean; reference: string }>({ url: "wallets/deposit", method: "POST", data: { currency, amount, method } }),
  /** POST wallets/payout */
  payout: (currency: CurrencyCode, amount: number, beneficiary: string) =>
    requestData<{ ok: boolean; reference: string }>({ url: "wallets/payout", method: "POST", data: { currency, amount, beneficiary } }),
};

// ---- Risk ----
export const risk = {
  profile: () => requestData<RiskProfile>({ url: "risk/profile", method: "GET" }),
};

// ---- Customers ----
export const customers = {
  list: () => requestData<Customer[]>({ url: "customers", method: "GET" }),
};

// ---- Commerce ----
export const products = {
  list: () => requestData<Product[]>({ url: "products", method: "GET" }),
  create: (data: Partial<Product>) =>
    requestData<Product>({ url: "products", method: "POST", data }),
  remove: (id: string) =>
    requestData<{ ok: boolean }>({ url: `products/${id}`, method: "DELETE" }),
};

export const stores = {
  list: async (): Promise<Store[]> => {
    const res = await requestData<Store[] | { items?: Store[]; stores?: Store[] }>({
      url: "stores",
      method: "GET",
    });
    if (Array.isArray(res)) return res;
    if (res && Array.isArray(res.items)) return res.items;
    if (res && Array.isArray(res.stores)) return res.stores;
    return [];
  },
};

export type ManagedPaymentLink = {
  id: string;
  storeId: string;
  storeName: string;
  name: string;
  description: string | null;
  externalReference: string | null;
  kind: "fixed" | "dynamic";
  currency: string;
  fractionDigits: number;
  amountMinor: number | null;
  minAmountMinor: number | null;
  maxAmountMinor: number | null;
  url: string;
  status: "active" | "inactive" | "expired" | "exhausted" | "unavailable";
  active: boolean;
  maxUses: number | null;
  uses: number;
  conversions: number;
  expiresAt: string | null;
  createdAt: string;
};

export type CreatePaymentLink = {
  storeId: string;
  name: string;
  description?: string;
  externalReference?: string;
  kind: "fixed" | "dynamic";
  currency: string;
  amountMinor?: number;
  minAmountMinor?: number;
  maxAmountMinor?: number;
  maxUses?: number;
  expiresAt?: string;
};

export const paymentLinks = {
  list: (page: number) => requestData<{ items: ManagedPaymentLink[]; page: number; limit: number; total: number }>({
    url: "payment-links",
    method: "GET",
    params: { page },
  }),
  create: (data: CreatePaymentLink) => requestData<ManagedPaymentLink>({ url: "payment-links", method: "POST", data }),
  update: (id: string, data: { name?: string; description?: string; active?: boolean }) =>
    requestData<ManagedPaymentLink>({ url: `payment-links/${id}`, method: "PATCH", data }),
};

export const invoices = {
  list: () => requestData<Invoice[]>({ url: "invoices", method: "GET" }),
};

export const subscriptions = {
  list: () => requestData<Subscription[]>({ url: "subscriptions", method: "GET" }),
};

// ---- Developers ----
export const apiKeys = {
  list: () => requestData<ApiKey[]>({ url: "api-keys", method: "GET" }),
  create: (data: { name: string; environment: "live" | "test"; scopes: string[]; storeId: string }) =>
    requestData<ApiKey>({ url: "api-keys", method: "POST", data }),
  reveal: (id: string) =>
    requestData<ApiKey & { fullKey: string }>({ url: `api-keys/${id}/reveal`, method: "POST" }),
  revoke: (id: string) =>
    requestData<{ ok: boolean }>({ url: `api-keys/${id}`, method: "DELETE" }),
};

export const webhooks = {
  list: () => requestData<Webhook[]>({ url: "webhooks", method: "GET" }),
  create: (data: { url: string; events: string[]; storeId: string }) =>
    requestData<Webhook>({ url: "webhooks", method: "POST", data }),
  update: (id: string, url: string, events: string[]) =>
    requestData<Webhook>({ url: `webhooks/${id}`, method: "PUT", data: { url, events } }),
  remove: (id: string) =>
    requestData<{ ok: boolean }>({ url: `webhooks/${id}`, method: "DELETE" }),
};

// ---- Treasury ----
export const treasury = {
  overview: () => requestData<TreasuryOverview>({ url: "treasury/overview", method: "GET" }),
};

// ---- Checkout (v3.1) ----
export const checkout = {
  /** POST checkout/session — create checkout session (uses API key, not JWT) */
  createSession: (data: {
    amount: number;
    currency: string;
    reference: string;
    customerEmail: string;
    metadata?: Record<string, string>;
  }) =>
    requestData<{
      sessionId: string;
      checkoutUrl: string;
    }>({ url: "checkout/session", method: "POST", data }),
  /** GET checkout/session/:id — load session details (public) */
  loadSession: (id: string) =>
    requestData<{
      sessionId: string;
      storeName: string;
      amount: number;
      currency: string;
      reference: string;
    }>({ url: `checkout/session/${id}`, method: "GET" }),
};

// ---- KYC ----
export const kyc = {
  status: () =>
    requestData<{ status: string; submittedAt?: string; documents?: unknown[]; riskFlags?: string[] }>({
      url: "kyc/status",
      method: "GET",
    }),
};

// ---- Admin ----
export const admin = {
  overview: () =>
    requestData<Record<string, unknown>>({ url: "admin/overview", method: "GET" }),
  treasury: () => requestData<TreasuryOverview>({ url: "admin/treasury/overview", method: "GET" }),
  merchants: async (): Promise<AdminMerchant[]> => {
    const res = await requestData<
      AdminMerchant[] | { merchants?: AdminMerchant[]; items?: AdminMerchant[] }
    >({ url: "admin/merchants", method: "GET" });
    if (Array.isArray(res)) return res;
    if (res && Array.isArray(res.merchants)) return res.merchants;
    if (res && Array.isArray(res.items)) return res.items;
    return [];
  },
  updateMerchant: (id: string, payload: Record<string, unknown>) =>
    requestData<Record<string, unknown>>({ url: `admin/merchants/${id}`, method: "PATCH", data: payload }),
  setMerchantStatus: async (id: string, status: AdminMerchant["status"]) => {
    try {
      return await requestData<{ ok?: boolean }>({
        url: `admin/merchants/${id}`,
        method: "PATCH",
        data: { status: status.toUpperCase() },
      });
    } catch {
      return requestData<{ ok?: boolean }>({
        url: `admin/merchants/${id}/status`,
        method: "POST",
        data: { status },
      });
    }
  },
  transactions: (params: Record<string, unknown> = {}) =>
    requestData<Record<string, unknown>>({ url: "admin/transactions", method: "GET", params }),
  wallets: () =>
    requestData<Record<string, unknown>>({ url: "admin/wallets", method: "GET" }),
  releaseSettlements: (payload: { movementIds?: string[]; walletId?: string; merchantId?: string }) =>
    requestData<{ releasedCount: number; releasedAmount: number; affectedWallets?: string[] }>({
      url: "admin/settlements/release",
      method: "POST",
      data: payload,
    }),
  gateways: () =>
    requestData<Record<string, unknown>>({ url: "admin/gateways", method: "GET" }),
  kycQueue: () => requestData<KycReview[]>({ url: "admin/kyc", method: "GET" }),
  kycDecision: (id: string, decision: "approved" | "rejected") =>
    requestData<{ ok: boolean }>({ url: `admin/kyc/${id}/${decision}`, method: "POST" }),
  health: () => requestData<SystemHealth>({ url: "admin/health", method: "GET" }),
  revenue: () =>
    requestData<{ total: number; series: { date: string; value: number }[] }>({ url: "admin/revenue", method: "GET" }),
};


export const finance = {
  /** GET finance/overview?currency=EUR */
  overview: (currency = "EUR") =>
    requestData<FinanceOverview>({ url: "finance/overview", method: "GET", params: { currency } }),
  /** GET finance/releases?currency=EUR */
  releases: (currency = "EUR") =>
    requestData<FinanceReleasesResponse>({ url: "finance/releases", method: "GET", params: { currency } }),
  /** GET finance/stores?currency=EUR */
  stores: (currency = "EUR") =>
    requestData<FinanceStoresResponse>({ url: "finance/stores", method: "GET", params: { currency } }),
  /** GET payout-statements?currency=EUR */
  payoutStatements: (currency = "EUR") =>
    requestData<PayoutStatementsResponse>({ url: "payout-statements", method: "GET", params: { currency } }),
  /** GET finance/fx-quotes?base=EUR&quotes=BRL,USDT */
  fxQuotes: (base = "EUR", quotes = "BRL,USDT") =>
    requestData<FxQuote[]>({ url: "finance/fx-quotes", method: "GET", params: { base, quotes } }),
};

// ---- Payout Requests (v1) ----
type PayoutRequestWire = Omit<PayoutRequest, "status"> & { status: string };

function normalizePayoutRequest(value: PayoutRequestWire): PayoutRequest {
  const status = value.status.toLowerCase();
  if (status === "pending_manager") return { ...value, status: "under_review" };
  if (status === "canceled") return { ...value, status: "cancelled" };
  if (status === "draft" || status === "requested" || status === "under_review"
    || status === "rejected" || status === "cancelled" || status === "stale" || status === "confirmed") {
    return { ...value, status };
  }
  return { ...value, status: "stale" };
}

export const payoutRequests = {
  /** GET payout-requests/funding-options?storeId=&currency= */
  fundingOptions: (storeId: string, currency = "EUR") =>
    requestData<PayoutFundingOptionsResponse>({ url: "payout-requests/funding-options", method: "GET", params: { storeId, currency } }),
  /** GET payout-requests */
  list: async (): Promise<PayoutRequestsResponse> => {
    const value = await requestData<{ items: PayoutRequestWire[] }>({ url: "payout-requests", method: "GET" });
    return { items: (value.items ?? []).map(normalizePayoutRequest) };
  },
  /** POST payout-requests */
  create: (payload: CreatePayoutRequestPayload) =>
    requestData<PayoutRequestWire>({ url: "payout-requests", method: "POST", data: payload }).then(normalizePayoutRequest),
  /** PATCH payout-requests/:id */
  update: (id: string, payload: UpdatePayoutRequestPayload) =>
    requestData<PayoutRequest>({ url: `payout-requests/${id}`, method: "PATCH", data: payload }),
  /** DELETE payout-requests/:id (logical cancel) */
  cancel: (id: string) =>
    requestData<{ ok: boolean }>({ url: `payout-requests/${id}`, method: "DELETE" }),
  /** POST payout-requests/:id/request-manager */
  requestManager: (id: string, expectedVersion: number) =>
    requestData<PayoutRequestWire>({ url: `payout-requests/${id}/request-manager`, method: "POST", data: { expectedVersion } }).then(normalizePayoutRequest),
  /** POST payout-requests/:id/preview-confirmation */
  previewConfirmation: (id: string, expectedVersion: number) =>
    requestData<PayoutConfirmationPreview>({ url: `payout-requests/${id}/preview-confirmation`, method: "POST", data: { expectedVersion } }),
  /** POST payout-requests/:id/verify-manager */
  verifyManager: (id: string, payload: PayoutManagerVerificationPayload) =>
    requestData<PayoutConfirmationResult>({ url: `payout-requests/${id}/verify-manager`, method: "POST", data: payload }),
  /** POST payout-requests/:id/confirm */
  confirm: (id: string, challengeId: string, bankTransferConfirmed: boolean) =>
    requestData<PayoutConfirmationResult>({ url: `payout-requests/${id}/confirm`, method: "POST", data: { challengeId, bankTransferConfirmed } }),
};

// ---- Merchant Profile ----
export const merchant = {
  profile: () => requestData<MerchantProfile>({ url: "merchant/profile", method: "GET" }),
};

export const xpApi = {
  auth, analytics, transactions, wallets, risk, customers, products, stores,
  paymentLinks, invoices, subscriptions, apiKeys, webhooks, treasury, checkout,
  kyc, admin, finance, payoutRequests, merchant,
};

export type XpApi = typeof xpApi;
