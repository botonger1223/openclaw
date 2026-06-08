import { describe, expect, it } from "vitest";
import type { OpenClawConfig } from "../../config/config.js";
import {
  createAccountListHelpers,
  createEnabledAccountsLister,
  mergeChannelAccountConfig,
  resolveChannelAccountConfig,
} from "./account-helpers.js";

const { listConfiguredAccountIds, listAccountIds, resolveDefaultAccountId } =
  createAccountListHelpers("testchannel");

function cfg(accounts?: Record<string, unknown> | null): OpenClawConfig {
  if (accounts === null) {
    return { channels: { testchannel: {} } } as unknown as OpenClawConfig;
  }
  if (accounts === undefined) {
    return {} as unknown as OpenClawConfig;
  }
  return { channels: { testchannel: { accounts } } } as unknown as OpenClawConfig;
}

describe("createAccountListHelpers", () => {
  describe("listConfiguredAccountIds", () => {
    it("returns empty for missing config", () => {
      expect(listConfiguredAccountIds({} as OpenClawConfig)).toEqual([]);
    });

    it("returns empty when no accounts key", () => {
      expect(listConfiguredAccountIds(cfg(null))).toEqual([]);
    });

    it("returns empty for empty accounts object", () => {
      expect(listConfiguredAccountIds(cfg({}))).toEqual([]);
    });

    it("filters out empty keys", () => {
      expect(listConfiguredAccountIds(cfg({ "": {}, a: {} }))).toEqual(["a"]);
    });

    it("returns account keys", () => {
      expect(listConfiguredAccountIds(cfg({ work: {}, personal: {} }))).toEqual([
        "work",
        "personal",
      ]);
    });
  });

  describe("listAccountIds", () => {
    it('returns ["default"] for empty config', () => {
      expect(listAccountIds({} as OpenClawConfig)).toEqual(["default"]);
    });

    it('returns ["default"] for empty accounts', () => {
      expect(listAccountIds(cfg({}))).toEqual(["default"]);
    });

    it("returns sorted ids", () => {
      expect(listAccountIds(cfg({ z: {}, a: {}, m: {} }))).toEqual(["a", "m", "z"]);
    });
  });

  describe("resolveDefaultAccountId", () => {
    it('returns "default" when present', () => {
      expect(resolveDefaultAccountId(cfg({ default: {}, other: {} }))).toBe("default");
    });

    it("returns first sorted id when no default", () => {
      expect(resolveDefaultAccountId(cfg({ beta: {}, alpha: {} }))).toBe("alpha");
    });

    it('returns "default" for empty config', () => {
      expect(resolveDefaultAccountId({} as OpenClawConfig)).toBe("default");
    });
  });
});

describe("resolveChannelAccountConfig", () => {
  it("returns undefined for missing channel", () => {
    expect(resolveChannelAccountConfig({} as OpenClawConfig, "testchannel", "work")).toBe(
      undefined,
    );
  });

  it("returns undefined for missing accounts", () => {
    expect(resolveChannelAccountConfig(cfg(null), "testchannel", "work")).toBe(undefined);
  });

  it("returns account config by id", () => {
    const acct = { token: "abc" };
    expect(resolveChannelAccountConfig(cfg({ work: acct }), "testchannel", "work")).toEqual(acct);
  });

  it("returns undefined for unknown account id", () => {
    expect(resolveChannelAccountConfig(cfg({ work: {} }), "testchannel", "other")).toBe(undefined);
  });
});

describe("mergeChannelAccountConfig", () => {
  it("returns base config when no account overrides", () => {
    const base = {
      channels: { testchannel: { enabled: true, mode: "fast" } },
    } as unknown as OpenClawConfig;
    const merged = mergeChannelAccountConfig<{ enabled?: boolean; mode?: string }>(
      base,
      "testchannel",
      "work",
    );
    expect(merged).toEqual({ enabled: true, mode: "fast" });
  });

  it("merges account overrides on top of base", () => {
    const base = {
      channels: {
        testchannel: {
          enabled: true,
          mode: "fast",
          accounts: { work: { mode: "slow" } },
        },
      },
    } as unknown as OpenClawConfig;
    const merged = mergeChannelAccountConfig<{ enabled?: boolean; mode?: string }>(
      base,
      "testchannel",
      "work",
    );
    expect(merged).toEqual({ enabled: true, mode: "slow" });
  });

  it("excludes accounts key from result", () => {
    const base = {
      channels: {
        testchannel: { enabled: true, accounts: { work: { mode: "slow" } } },
      },
    } as unknown as OpenClawConfig;
    const merged = mergeChannelAccountConfig<Record<string, unknown>>(base, "testchannel", "work");
    expect(merged).not.toHaveProperty("accounts");
  });
});

describe("createEnabledAccountsLister", () => {
  type TestAccount = { accountId: string; enabled: boolean };

  it("filters to enabled accounts only", () => {
    const listIds = () => ["a", "b", "c"];
    const resolve = (params: { cfg: OpenClawConfig; accountId: string }): TestAccount => ({
      accountId: params.accountId,
      enabled: params.accountId !== "b",
    });
    const lister = createEnabledAccountsLister(listIds, resolve);
    const result = lister({} as OpenClawConfig);
    expect(result).toEqual([
      { accountId: "a", enabled: true },
      { accountId: "c", enabled: true },
    ]);
  });

  it("returns empty array when all disabled", () => {
    const listIds = () => ["a"];
    const resolve = (params: { cfg: OpenClawConfig; accountId: string }): TestAccount => ({
      accountId: params.accountId,
      enabled: false,
    });
    const lister = createEnabledAccountsLister(listIds, resolve);
    expect(lister({} as OpenClawConfig)).toEqual([]);
  });
});
