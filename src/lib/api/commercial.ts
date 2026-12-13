import { requestData } from "./client";

export const commercialBillingKinds = [
  "FREE", "TRIAL", "ONE_TIME", "PERPETUAL", "MONTHLY", "ANNUAL", "USAGE_BASED",
] as const;
export const commercialFeatureCodes = [
  "platform.explore", "demo.payment-intelligence", "commerce.catalog-export",
] as const;
export const commercialPageSize = 100;

export type BillingKind = typeof commercialBillingKinds[number];
export type FeatureCode = typeof commercialFeatureCodes[number];
export type LicenseStatus = "ACTIVE" | "SUSPENDED" | "REVOKED";

export interface PlanInput {
  code: string;
  name: string;
  billingKind: BillingKind;
  featureCodes: FeatureCode[];
}

export interface CommercialPlan extends PlanInput {
  version: number;
  publishedAt: string;
}

export interface GrantInput {
  merchantId: string;
  storeId?: string;
  planCode: string;
  planVersion: number;
  validFrom?: string;
  validUntil?: string;
}

export interface CommercialLicense extends Omit<GrantInput, "storeId" | "validFrom" | "validUntil"> {
  id: string;
  storeId: string | null;
  validFrom: string;
  validUntil: string | null;
  status: LicenseStatus;
  createdAt: string;
}

interface EntitlementSource {
  planCode: string;
  version: number;
  licenseId: string | null;
  featureCodes: FeatureCode[];
}

interface Entitlements {
  merchantId: string;
  storeId: string | null;
  featureCodes: FeatureCode[];
  sources: EntitlementSource[];
}

interface CatalogProduct {
  id: string;
  name: string;
  description: string | null;
  price: string;
  currency: string;
  active: boolean;
  stock: number | null;
  createdAt: string;
}

interface MerchantOption {
  id: string;
  name: string;
  email: string;
  stores: { id: string; name: string; storeCode: string; status: string }[];
}

interface CommercialAuditEntry {
  id: string;
  actorId: string;
  action: "PLAN_PUBLISHED" | "LICENSE_GRANTED" | "LICENSE_STATUS_CHANGED";
  targetId: string;
  details: Record<string, unknown>;
  occurredAt: string;
}

export const commercialApi = {
  listPlans: (offset: number) =>
    requestData<CommercialPlan[]>({ url: "commercial/plans", params: { offset } }),
  entitlements: (storeId?: string) =>
    requestData<Entitlements>({ url: "commercial/entitlements", params: { storeId } }),
  catalogExport: (offset: number) =>
    requestData<CatalogProduct[]>({ url: "commercial/catalog-export", params: { offset } }),
  admin: {
    listPlans: (offset: number) =>
      requestData<CommercialPlan[]>({ url: "admin/commercial/plans", params: { offset } }),
    publishPlan: (data: PlanInput) =>
      requestData<CommercialPlan>({ url: "admin/commercial/plans", method: "POST", data }),
    merchants: (search: string, page: number) =>
      requestData<{ items: MerchantOption[]; pagination: { totalPages: number } }>({
        url: "admin/merchants",
        params: { search, page, limit: 25 },
      }),
    licenses: (merchantId: string, offset: number) =>
      requestData<CommercialLicense[]>({ url: "admin/commercial/licenses", params: { merchantId, offset } }),
    grant: (data: GrantInput) =>
      requestData<CommercialLicense>({ url: "admin/commercial/licenses", method: "POST", data }),
    setStatus: (id: string, status: LicenseStatus) =>
      requestData<CommercialLicense>({
        url: `admin/commercial/licenses/${id}/status`, method: "PATCH", data: { status },
      }),
    audit: (offset: number) =>
      requestData<CommercialAuditEntry[]>({ url: "admin/commercial/audit", params: { offset } }),
  },
};
