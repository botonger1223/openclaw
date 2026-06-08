import { describe, expect, it } from "vitest";
import { normalizeGroupActivation, parseActivationCommand } from "./group-activation.js";

describe("normalizeGroupActivation", () => {
  it("returns mention for 'mention'", () => {
    expect(normalizeGroupActivation("mention")).toBe("mention");
  });

  it("returns always for 'always'", () => {
    expect(normalizeGroupActivation("always")).toBe("always");
  });

  it("is case-insensitive", () => {
    expect(normalizeGroupActivation("MENTION")).toBe("mention");
    expect(normalizeGroupActivation("Always")).toBe("always");
  });

  it("returns undefined for unknown values", () => {
    expect(normalizeGroupActivation("other")).toBeUndefined();
  });

  it("returns undefined for null", () => {
    expect(normalizeGroupActivation(null)).toBeUndefined();
  });

  it("returns undefined for undefined", () => {
    expect(normalizeGroupActivation(undefined)).toBeUndefined();
  });

  it("returns undefined for empty string", () => {
    expect(normalizeGroupActivation("")).toBeUndefined();
  });

  it("trims whitespace", () => {
    expect(normalizeGroupActivation("  mention  ")).toBe("mention");
  });
});

describe("parseActivationCommand", () => {
  it("returns no command for empty string", () => {
    expect(parseActivationCommand("")).toEqual({ hasCommand: false });
  });

  it("returns no command for undefined", () => {
    expect(parseActivationCommand(undefined)).toEqual({ hasCommand: false });
  });

  it("returns no command for unrelated text", () => {
    expect(parseActivationCommand("hello world")).toEqual({ hasCommand: false });
  });

  it("parses /activation without a mode", () => {
    expect(parseActivationCommand("/activation")).toEqual({
      hasCommand: true,
      mode: undefined,
    });
  });

  it("parses /activation mention", () => {
    expect(parseActivationCommand("/activation mention")).toEqual({
      hasCommand: true,
      mode: "mention",
    });
  });

  it("parses /activation always", () => {
    expect(parseActivationCommand("/activation always")).toEqual({
      hasCommand: true,
      mode: "always",
    });
  });

  it("returns undefined mode for unknown activation value", () => {
    expect(parseActivationCommand("/activation unknown")).toEqual({
      hasCommand: true,
      mode: undefined,
    });
  });
});
