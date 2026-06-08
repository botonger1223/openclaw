import type { OpenClawConfig } from "../../config/config.js";
import { DEFAULT_ACCOUNT_ID } from "../../routing/session-key.js";

export function createAccountListHelpers(channelKey: string) {
  function listConfiguredAccountIds(cfg: OpenClawConfig): string[] {
    const channel = cfg.channels?.[channelKey];
    const accounts = (channel as Record<string, unknown> | undefined)?.accounts;
    if (!accounts || typeof accounts !== "object") {
      return [];
    }
    return Object.keys(accounts as Record<string, unknown>).filter(Boolean);
  }

  function listAccountIds(cfg: OpenClawConfig): string[] {
    const ids = listConfiguredAccountIds(cfg);
    if (ids.length === 0) {
      return [DEFAULT_ACCOUNT_ID];
    }
    return ids.toSorted((a, b) => a.localeCompare(b));
  }

  function resolveDefaultAccountId(cfg: OpenClawConfig): string {
    const ids = listAccountIds(cfg);
    if (ids.includes(DEFAULT_ACCOUNT_ID)) {
      return DEFAULT_ACCOUNT_ID;
    }
    return ids[0] ?? DEFAULT_ACCOUNT_ID;
  }

  return { listConfiguredAccountIds, listAccountIds, resolveDefaultAccountId };
}

/**
 * Look up per-account config from `cfg.channels[channelKey].accounts[accountId]`.
 */
export function resolveChannelAccountConfig<T>(
  cfg: OpenClawConfig,
  channelKey: string,
  accountId: string,
): T | undefined {
  const channel = cfg.channels?.[channelKey];
  const accounts = (channel as Record<string, unknown> | undefined)?.accounts;
  if (!accounts || typeof accounts !== "object") {
    return undefined;
  }
  return (accounts as Record<string, unknown>)[accountId] as T | undefined;
}

/**
 * Merge channel-level config (without `accounts`) with per-account overrides.
 */
export function mergeChannelAccountConfig<T extends Record<string, unknown>>(
  cfg: OpenClawConfig,
  channelKey: string,
  accountId: string,
): T {
  const channel = (cfg.channels?.[channelKey] ?? {}) as T & { accounts?: unknown };
  const { accounts: _ignored, ...base } = channel;
  const account = resolveChannelAccountConfig<Partial<T>>(cfg, channelKey, accountId) ?? {};
  return { ...base, ...account } as T;
}

/**
 * Create a `listEnabled*Accounts` function from an ID lister and account resolver.
 */
export function createEnabledAccountsLister<R extends { enabled: boolean }>(
  listIds: (cfg: OpenClawConfig) => string[],
  resolveAccount: (params: { cfg: OpenClawConfig; accountId: string }) => R,
): (cfg: OpenClawConfig) => R[] {
  return (cfg) =>
    listIds(cfg)
      .map((accountId) => resolveAccount({ cfg, accountId }))
      .filter((account) => account.enabled);
}
