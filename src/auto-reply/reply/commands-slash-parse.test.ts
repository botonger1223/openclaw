import { describe, expect, it } from "vitest";
import { parseSlashCommandActionArgs, parseSlashCommandOrNull } from "./commands-slash-parse.js";

describe("parseSlashCommandActionArgs", () => {
  it("returns no-match for unrelated text", () => {
    expect(parseSlashCommandActionArgs("hello world", "/agent")).toEqual({ kind: "no-match" });
  });

  it("returns empty when only slash prefix is present", () => {
    expect(parseSlashCommandActionArgs("/agent", "/agent")).toEqual({ kind: "empty" });
  });

  it("returns empty for prefix with trailing whitespace", () => {
    expect(parseSlashCommandActionArgs("/agent   ", "/agent")).toEqual({ kind: "empty" });
  });

  it("parses action without args", () => {
    expect(parseSlashCommandActionArgs("/agent list", "/agent")).toEqual({
      kind: "parsed",
      action: "list",
      args: "",
    });
  });

  it("parses action with args", () => {
    expect(parseSlashCommandActionArgs("/agent spawn my task here", "/agent")).toEqual({
      kind: "parsed",
      action: "spawn",
      args: "my task here",
    });
  });

  it("is case-insensitive for prefix", () => {
    expect(parseSlashCommandActionArgs("/AGENT list", "/agent")).toEqual({
      kind: "parsed",
      action: "list",
      args: "",
    });
  });

  it("lowercases the action", () => {
    const result = parseSlashCommandActionArgs("/agent LIST", "/agent");
    expect(result).toEqual({ kind: "parsed", action: "list", args: "" });
  });

  it("handles leading whitespace", () => {
    expect(parseSlashCommandActionArgs("  /agent list", "/agent")).toEqual({
      kind: "parsed",
      action: "list",
      args: "",
    });
  });

  it("preserves multiline args", () => {
    const result = parseSlashCommandActionArgs("/agent send line1\nline2", "/agent");
    expect(result).toEqual({ kind: "parsed", action: "send", args: "line1\nline2" });
  });
});

describe("parseSlashCommandOrNull", () => {
  it("returns null for non-matching text", () => {
    expect(parseSlashCommandOrNull("hello", "/agent", { invalidMessage: "Bad" })).toBeNull();
  });

  it("returns default action on empty command", () => {
    expect(parseSlashCommandOrNull("/agent", "/agent", { invalidMessage: "Bad" })).toEqual({
      ok: true,
      action: "show",
      args: "",
    });
  });

  it("uses custom default action", () => {
    expect(
      parseSlashCommandOrNull("/agent", "/agent", {
        invalidMessage: "Bad",
        defaultAction: "list",
      }),
    ).toEqual({ ok: true, action: "list", args: "" });
  });

  it("returns parsed result", () => {
    expect(parseSlashCommandOrNull("/agent kill 123", "/agent", { invalidMessage: "Bad" })).toEqual(
      { ok: true, action: "kill", args: "123" },
    );
  });
});
