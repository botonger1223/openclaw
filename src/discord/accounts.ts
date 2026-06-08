import { createAccountActionGate } from "../channels/plugins/account-action-gate.js";
import {
  createAccountListHelpers,
  createEnabledAccountsLister,
  mergeChannelAccountConfig,
  resolveChannelAccountConfig,
} from "../channels/plugins/account-helpers.js";
import type { OpenClawConfig } from "../config/config.js";
import type { DiscordAccountConfig, DiscordActionConfig } from "../config/types.js";
import { normalizeAccountId } from "../routing/session-key.js";
import { resolveDiscordToken } from "./token.js";

export type ResolvedDiscordAccount = {
  accountId: string;
  enabled: boolean;
  name?: string;
  token: string;
  tokenSource: "env" | "config" | "none";
  config: DiscordAccountConfig;
};

const CHANNEL_KEY = "discord";

const { listAccountIds, resolveDefaultAccountId } = createAccountListHelpers(CHANNEL_KEY);
export const listDiscordAccountIds = listAccountIds;
export const resolveDefaultDiscordAccountId = resolveDefaultAccountId;

export function createDiscordActionGate(params: {
  cfg: OpenClawConfig;
  accountId?: string | null;
}): (key: keyof DiscordActionConfig, defaultValue?: boolean) => boolean {
  const accountId = normalizeAccountId(params.accountId);
  return createAccountActionGate({
    baseActions: params.cfg.channels?.discord?.actions,
    accountActions: resolveChannelAccountConfig<DiscordAccountConfig>(
      params.cfg,
      CHANNEL_KEY,
      accountId,
    )?.actions,
  });
}

export function resolveDiscordAccount(params: {
  cfg: OpenClawConfig;
  accountId?: string | null;
}): ResolvedDiscordAccount {
  const accountId = normalizeAccountId(params.accountId);
  const baseEnabled = params.cfg.channels?.discord?.enabled !== false;
  const merged = mergeChannelAccountConfig<DiscordAccountConfig>(
    params.cfg,
    CHANNEL_KEY,
    accountId,
  );
  const accountEnabled = merged.enabled !== false;
  const enabled = baseEnabled && accountEnabled;
  const tokenResolution = resolveDiscordToken(params.cfg, { accountId });
  return {
    accountId,
    enabled,
    name: merged.name?.trim() || undefined,
    token: tokenResolution.token,
    tokenSource: tokenResolution.source,
    config: merged,
  };
}

export const listEnabledDiscordAccounts = createEnabledAccountsLister(
  listDiscordAccountIds,
  resolveDiscordAccount,
);
