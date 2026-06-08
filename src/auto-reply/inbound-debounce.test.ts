import { describe, expect, it, vi } from "vitest";
import type { OpenClawConfig } from "../config/config.js";
import { createInboundDebouncer, resolveInboundDebounceMs } from "./inbound-debounce.js";

function makeConfig(overrides?: {
  debounceMs?: number;
  byChannel?: Record<string, number>;
}): OpenClawConfig {
  return {
    messages: {
      inbound: {
        debounceMs: overrides?.debounceMs,
        byChannel: overrides?.byChannel,
      },
    },
  } as unknown as OpenClawConfig;
}

describe("resolveInboundDebounceMs", () => {
  it("returns 0 when no config is set", () => {
    const cfg = {} as unknown as OpenClawConfig;
    expect(resolveInboundDebounceMs({ cfg, channel: "telegram" })).toBe(0);
  });

  it("uses base debounceMs", () => {
    const cfg = makeConfig({ debounceMs: 500 });
    expect(resolveInboundDebounceMs({ cfg, channel: "telegram" })).toBe(500);
  });

  it("uses channel-specific override", () => {
    const cfg = makeConfig({ debounceMs: 500, byChannel: { telegram: 1000 } });
    expect(resolveInboundDebounceMs({ cfg, channel: "telegram" })).toBe(1000);
  });

  it("falls back to base when channel not in overrides", () => {
    const cfg = makeConfig({ debounceMs: 500, byChannel: { discord: 1000 } });
    expect(resolveInboundDebounceMs({ cfg, channel: "telegram" })).toBe(500);
  });

  it("uses overrideMs when provided", () => {
    const cfg = makeConfig({ debounceMs: 500, byChannel: { telegram: 1000 } });
    expect(resolveInboundDebounceMs({ cfg, channel: "telegram", overrideMs: 2000 })).toBe(2000);
  });

  it("ignores non-finite values", () => {
    const cfg = makeConfig({ debounceMs: NaN });
    expect(resolveInboundDebounceMs({ cfg, channel: "telegram" })).toBe(0);
  });
});

describe("createInboundDebouncer", () => {
  it("flushes immediately when debounceMs is 0", async () => {
    const flushed: string[][] = [];
    const debouncer = createInboundDebouncer<string>({
      debounceMs: 0,
      buildKey: (item) => item,
      onFlush: async (items) => {
        flushed.push(items);
      },
    });
    await debouncer.enqueue("msg1");
    expect(flushed).toHaveLength(1);
    expect(flushed[0]).toEqual(["msg1"]);
  });

  it("flushes immediately when shouldDebounce returns false", async () => {
    const flushed: string[][] = [];
    const debouncer = createInboundDebouncer<string>({
      debounceMs: 5000,
      buildKey: (item) => item,
      shouldDebounce: () => false,
      onFlush: async (items) => {
        flushed.push(items);
      },
    });
    await debouncer.enqueue("msg1");
    expect(flushed).toHaveLength(1);
  });

  it("flushes immediately when key is null", async () => {
    const flushed: string[][] = [];
    const debouncer = createInboundDebouncer<string>({
      debounceMs: 5000,
      buildKey: () => null,
      onFlush: async (items) => {
        flushed.push(items);
      },
    });
    await debouncer.enqueue("msg1");
    expect(flushed).toHaveLength(1);
  });

  it("batches items with same key during debounce window", async () => {
    vi.useFakeTimers();
    const flushed: string[][] = [];
    const debouncer = createInboundDebouncer<string>({
      debounceMs: 100,
      buildKey: (_item) => "same-key",
      onFlush: async (items) => {
        flushed.push(items);
      },
    });
    void debouncer.enqueue("msg1");
    void debouncer.enqueue("msg2");
    await vi.advanceTimersByTimeAsync(150);
    expect(flushed).toHaveLength(1);
    expect(flushed[0]).toEqual(["msg1", "msg2"]);
    vi.useRealTimers();
  });

  it("calls onError when flush throws during debounced flush", async () => {
    vi.useFakeTimers();
    const errors: unknown[] = [];
    const debouncer = createInboundDebouncer<string>({
      debounceMs: 100,
      buildKey: (item) => item,
      onFlush: async () => {
        throw new Error("flush failed");
      },
      onError: (err) => {
        errors.push(err);
      },
    });
    void debouncer.enqueue("msg1");
    await vi.advanceTimersByTimeAsync(150);
    expect(errors).toHaveLength(1);
    expect((errors[0] as Error).message).toBe("flush failed");
    vi.useRealTimers();
  });

  it("flushKey triggers flush for a specific key", async () => {
    vi.useFakeTimers();
    const flushed: string[][] = [];
    const debouncer = createInboundDebouncer<string>({
      debounceMs: 5000,
      buildKey: (item) => item,
      onFlush: async (items) => {
        flushed.push(items);
      },
    });
    void debouncer.enqueue("msg1");
    await debouncer.flushKey("msg1");
    expect(flushed).toHaveLength(1);
    vi.useRealTimers();
  });
});
