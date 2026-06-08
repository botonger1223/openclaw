import { describe, expect, it, vi } from "vitest";
import type { ReplyPayload } from "../types.js";
import { createBlockReplyCoalescer } from "./block-reply-coalescer.js";

function makeCoalescer(overrides?: {
  minChars?: number;
  maxChars?: number;
  idleMs?: number;
  joiner?: string;
  flushOnEnqueue?: boolean;
  shouldAbort?: () => boolean;
  onFlush?: (payload: ReplyPayload) => Promise<void> | void;
}) {
  const onFlush = overrides?.onFlush ?? vi.fn();
  const coalescer = createBlockReplyCoalescer({
    config: {
      minChars: overrides?.minChars ?? 10,
      maxChars: overrides?.maxChars ?? 100,
      idleMs: overrides?.idleMs ?? 0,
      joiner: overrides?.joiner,
      flushOnEnqueue: overrides?.flushOnEnqueue,
    },
    shouldAbort: overrides?.shouldAbort ?? (() => false),
    onFlush,
  });
  return { coalescer, onFlush };
}

describe("createBlockReplyCoalescer", () => {
  it("buffers text below minChars", () => {
    const { coalescer, onFlush } = makeCoalescer({ minChars: 20 });
    coalescer.enqueue({ text: "hi" });
    expect(onFlush).not.toHaveBeenCalled();
    expect(coalescer.hasBuffered()).toBe(true);
  });

  it("flushes when buffer exceeds maxChars", async () => {
    const flushed: ReplyPayload[] = [];
    const { coalescer } = makeCoalescer({
      minChars: 1,
      maxChars: 10,
      onFlush: (p) => {
        flushed.push(p);
      },
    });
    coalescer.enqueue({ text: "short" });
    coalescer.enqueue({ text: "another chunk" });
    await vi.waitFor(() => expect(flushed.length).toBeGreaterThanOrEqual(1));
  });

  it("flushes media payloads immediately", async () => {
    const flushed: ReplyPayload[] = [];
    const { coalescer } = makeCoalescer({
      onFlush: (p) => {
        flushed.push(p);
      },
    });
    coalescer.enqueue({ text: "photo", mediaUrl: "file:///tmp/img.jpg" });
    await vi.waitFor(() => expect(flushed.length).toBe(1));
    expect(flushed[0]?.mediaUrl).toBe("file:///tmp/img.jpg");
  });

  it("skips empty text payloads", () => {
    const { coalescer, onFlush } = makeCoalescer();
    coalescer.enqueue({ text: "" });
    coalescer.enqueue({ text: "   " });
    expect(onFlush).not.toHaveBeenCalled();
    expect(coalescer.hasBuffered()).toBe(false);
  });

  it("does not flush when aborted", async () => {
    let aborted = false;
    const { coalescer, onFlush } = makeCoalescer({
      minChars: 1,
      shouldAbort: () => aborted,
    });
    coalescer.enqueue({ text: "hello world" });
    aborted = true;
    await coalescer.flush({ force: true });
    expect(onFlush).not.toHaveBeenCalled();
  });

  it("force flush sends buffered content", async () => {
    const flushed: ReplyPayload[] = [];
    const { coalescer } = makeCoalescer({
      minChars: 999,
      onFlush: (p) => {
        flushed.push(p);
      },
    });
    coalescer.enqueue({ text: "some text" });
    await coalescer.flush({ force: true });
    expect(flushed).toHaveLength(1);
    expect(flushed[0]?.text).toBe("some text");
  });

  it("uses joiner between buffered texts", async () => {
    const flushed: ReplyPayload[] = [];
    const { coalescer } = makeCoalescer({
      minChars: 1,
      maxChars: 1000,
      joiner: "\n",
      onFlush: (p) => {
        flushed.push(p);
      },
    });
    coalescer.enqueue({ text: "line1" });
    coalescer.enqueue({ text: "line2" });
    await coalescer.flush({ force: true });
    expect(flushed[0]?.text).toBe("line1\nline2");
  });

  it("flushes each payload immediately in flushOnEnqueue mode", async () => {
    const flushed: ReplyPayload[] = [];
    const { coalescer } = makeCoalescer({
      flushOnEnqueue: true,
      onFlush: (p) => {
        flushed.push(p);
      },
    });
    coalescer.enqueue({ text: "first" });
    coalescer.enqueue({ text: "second" });
    await vi.waitFor(() => expect(flushed.length).toBe(2));
  });

  it("stop clears idle timer without error", () => {
    const { coalescer } = makeCoalescer({ idleMs: 5000 });
    coalescer.enqueue({ text: "hello" });
    coalescer.stop();
  });

  it("flushes on replyToId conflict", async () => {
    const flushed: ReplyPayload[] = [];
    const { coalescer } = makeCoalescer({
      minChars: 1,
      maxChars: 1000,
      onFlush: (p) => {
        flushed.push(p);
      },
    });
    coalescer.enqueue({ text: "first", replyToId: "a" });
    coalescer.enqueue({ text: "second", replyToId: "b" });
    await coalescer.flush({ force: true });
    expect(flushed.length).toBeGreaterThanOrEqual(2);
  });

  it("hasBuffered returns false after flush", async () => {
    const { coalescer } = makeCoalescer({
      minChars: 1,
      onFlush: () => {},
    });
    coalescer.enqueue({ text: "hello world" });
    await coalescer.flush({ force: true });
    expect(coalescer.hasBuffered()).toBe(false);
  });
});
