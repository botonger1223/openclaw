import { describe, expect, it } from "vitest";
import { parseConfigValue } from "./config-value.js";

describe("parseConfigValue", () => {
  it("returns error for empty string", () => {
    expect(parseConfigValue("")).toEqual({ error: "Missing value." });
  });

  it("returns error for whitespace-only string", () => {
    expect(parseConfigValue("   ")).toEqual({ error: "Missing value." });
  });

  it("parses true", () => {
    expect(parseConfigValue("true")).toEqual({ value: true });
  });

  it("parses false", () => {
    expect(parseConfigValue("false")).toEqual({ value: false });
  });

  it("parses null", () => {
    expect(parseConfigValue("null")).toEqual({ value: null });
  });

  it("parses integer", () => {
    expect(parseConfigValue("42")).toEqual({ value: 42 });
  });

  it("parses negative integer", () => {
    expect(parseConfigValue("-7")).toEqual({ value: -7 });
  });

  it("parses float", () => {
    expect(parseConfigValue("3.14")).toEqual({ value: 3.14 });
  });

  it("parses JSON object", () => {
    expect(parseConfigValue('{"key":"val"}')).toEqual({ value: { key: "val" } });
  });

  it("parses JSON array", () => {
    expect(parseConfigValue("[1,2,3]")).toEqual({ value: [1, 2, 3] });
  });

  it("returns error for invalid JSON object", () => {
    const result = parseConfigValue("{bad json}");
    expect(result.error).toContain("Invalid JSON");
  });

  it("parses double-quoted string", () => {
    expect(parseConfigValue('"hello"')).toEqual({ value: "hello" });
  });

  it("unquotes single-quoted string", () => {
    expect(parseConfigValue("'hello'")).toEqual({ value: "hello" });
  });

  it("returns plain string for unquoted text", () => {
    expect(parseConfigValue("some text")).toEqual({ value: "some text" });
  });

  it("trims whitespace", () => {
    expect(parseConfigValue("  42  ")).toEqual({ value: 42 });
  });

  it("treats non-numeric string as string", () => {
    expect(parseConfigValue("abc123")).toEqual({ value: "abc123" });
  });
});
