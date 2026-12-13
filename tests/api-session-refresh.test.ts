import assert from "node:assert/strict";
import { after, afterEach, test } from "node:test";
import { AxiosError, type InternalAxiosRequestConfig } from "axios";
import { XP_STORAGE_KEYS } from "../src/lib/storage/xp-storage";

const storage = new Map<string, string>();
const originalStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");

Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  },
});

const { api } = await import("../src/lib/api/client");
const { getMemRefresh, getMemToken, setMemAuth, useAuth } = await import("../src/stores/auth");

const user = { id: "merchant-1", name: "Merchant", email: "merchant@example.test", role: "merchant" } as const;
const originalAdapter = api.defaults.adapter;

function session(token: string) {
  setMemAuth(token, token, user);
  useAuth.setState({ user, accessToken: token, refreshToken: token, authenticated: true });
}

function response(config: InternalAxiosRequestConfig, data: unknown, status = 200) {
  return { config, data, status, statusText: String(status), headers: {} };
}

function unauthorized(config: InternalAxiosRequestConfig): never {
  throw new AxiosError("Unauthorized", "ERR_BAD_REQUEST", config, undefined, response(config, {}, 401));
}

afterEach(() => {
  api.defaults.adapter = originalAdapter;
  useAuth.getState().clearSession();
  storage.clear();
});

after(() => {
  if (originalStorage) Object.defineProperty(globalThis, "localStorage", originalStorage);
  else Reflect.deleteProperty(globalThis, "localStorage");
});

test("concurrent 401s share one refresh and retry with the persisted new token", async () => {
  session("old-token");
  let refreshCount = 0;
  let expiredRequests = 0;
  let allowRefresh!: () => void;
  const bothRequestsSent = new Promise<void>((resolve) => { allowRefresh = resolve; });

  api.defaults.adapter = async (config) => {
    if (config.url === "auth/refresh") {
      refreshCount++;
      assert.match(api.getUri(config), /\/api\/v1\/auth\/refresh$/);
      assert.deepEqual(JSON.parse(config.data), { refreshToken: "old-token" });
      await bothRequestsSent;
      return response(config, { success: true, data: { token: "new-token", merchant: user } });
    }
    if (config.headers.get("Authorization") === "Bearer old-token") {
      if (++expiredRequests === 2) allowRefresh();
      unauthorized(config);
    }
    assert.equal(config.headers.get("Authorization"), "Bearer new-token");
    return response(config, { resource: config.url });
  };

  const result = await Promise.all([api.get("wallets"), api.get("stores")]);
  assert.deepEqual(result.map((item) => item.data.resource), ["wallets", "stores"]);
  assert.equal(refreshCount, 1);
  assert.equal(getMemToken(), "new-token");
  assert.equal(getMemRefresh(), "new-token");
  assert.equal(useAuth.getState().accessToken, "new-token");
  assert.equal(useAuth.getState().refreshToken, "new-token");
  const persisted = JSON.parse(storage.get(XP_STORAGE_KEYS.auth) ?? "{}").state;
  assert.equal(persisted?.accessToken, "new-token");
  assert.equal(persisted?.refreshToken, "new-token");
});

test("failed refresh clears the affected session without a retry loop", async () => {
  session("old-token");
  const calls: string[] = [];
  api.defaults.adapter = async (config) => {
    calls.push(config.url ?? "");
    unauthorized(config);
  };

  await assert.rejects(api.get("wallets"), { status: 401 });
  assert.deepEqual(calls, ["wallets", "auth/refresh"]);
  assert.equal(getMemToken(), null);
  assert.equal(useAuth.getState().authenticated, false);
});

test("an in-flight refresh cannot restore or clear a replaced session", async () => {
  session("old-token");
  let retryCount = 0;
  api.defaults.adapter = async (config) => {
    if (config.url === "auth/refresh") {
      session("replacement-token");
      return response(config, { success: true, data: { token: "stale-refresh", merchant: user } });
    }
    retryCount++;
    unauthorized(config);
  };

  await assert.rejects(api.get("wallets"), { status: 401 });
  assert.equal(retryCount, 1);
  assert.equal(getMemToken(), "replacement-token");
  assert.equal(useAuth.getState().accessToken, "replacement-token");
});
