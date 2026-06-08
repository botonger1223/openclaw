import { describe, expect, it } from "vitest";
import { createDedupeCache } from "../../infra/dedupe.js";
import type { MsgContext } from "../templating.js";
import { buildInboundDedupeKey, shouldSkipDuplicateInbound } from "./inbound-dedupe.js";

function makeCtx(overrides?: Partial<MsgContext>): MsgContext {
  return {
    Provider: "telegram",
    From: "+1234567890",
    To: "bot",
    MessageSid: "msg-123",
    SessionKey: "session-1",
    AccountId: "acc-1",
    ...overrides,
  } as MsgContext;
}

describe("buildInboundDedupeKey", () => {
  it("builds a key from context fields", () => {
    const key = buildInboundDedupeKey(makeCtx());
    expect(key).toBeTruthy();
    expect(key).toContain("telegram");
    expect(key).toContain("msg-123");
  });

  it("returns null when provider is missing", () => {
    expect(
      buildInboundDedupeKey(
        makeCtx({ Provider: undefined, OriginatingChannel: undefined, Surface: undefined }),
      ),
    ).toBeNull();
  });

  it("returns null when MessageSid is missing", () => {
    expect(buildInboundDedupeKey(makeCtx({ MessageSid: undefined }))).toBeNull();
  });

  it("returns null when no peer ID is resolvable", () => {
    expect(
      buildInboundDedupeKey(
        makeCtx({
          From: undefined,
          To: undefined,
          OriginatingTo: undefined,
          SessionKey: undefined,
        }),
      ),
    ).toBeNull();
  });

  it("uses OriginatingChannel over Provider", () => {
    const key = buildInboundDedupeKey(
      makeCtx({ OriginatingChannel: "discord", Provider: "telegram" }),
    );
    expect(key).toContain("discord");
  });

  it("uses OriginatingTo as peer ID when available", () => {
    const key = buildInboundDedupeKey(makeCtx({ OriginatingTo: "origin-peer" }));
    expect(key).toContain("origin-peer");
  });

  it("includes thread ID when present", () => {
    const key = buildInboundDedupeKey(makeCtx({ MessageThreadId: 42 }));
    expect(key).toContain("42");
  });

  it("excludes thread ID when absent", () => {
    const withThread = buildInboundDedupeKey(makeCtx({ MessageThreadId: 100 }));
    const withoutThread = buildInboundDedupeKey(makeCtx());
    expect(withThread).not.toBe(withoutThread);
  });
});

describe("shouldSkipDuplicateInbound", () => {
  it("returns false for first occurrence", () => {
    const cache = createDedupeCache({ ttlMs: 60_000, maxSize: 100 });
    expect(shouldSkipDuplicateInbound(makeCtx(), { cache })).toBe(false);
  });

  it("returns true for duplicate occurrence", () => {
    const cache = createDedupeCache({ ttlMs: 60_000, maxSize: 100 });
    const ctx = makeCtx();
    shouldSkipDuplicateInbound(ctx, { cache });
    expect(shouldSkipDuplicateInbound(ctx, { cache })).toBe(true);
  });

  it("returns false when key cannot be built", () => {
    const cache = createDedupeCache({ ttlMs: 60_000, maxSize: 100 });
    expect(shouldSkipDuplicateInbound(makeCtx({ MessageSid: undefined }), { cache })).toBe(false);
  });

  it("returns false after TTL expires", () => {
    const cache = createDedupeCache({ ttlMs: 100, maxSize: 100 });
    const ctx = makeCtx();
    shouldSkipDuplicateInbound(ctx, { cache, now: 1000 });
    expect(shouldSkipDuplicateInbound(ctx, { cache, now: 1200 })).toBe(false);
  });
});
