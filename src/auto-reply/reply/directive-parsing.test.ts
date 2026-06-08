import { describe, expect, it } from "vitest";
import { skipDirectiveArgPrefix, takeDirectiveToken } from "./directive-parsing.js";

describe("skipDirectiveArgPrefix", () => {
  it("returns 0 for empty string", () => {
    expect(skipDirectiveArgPrefix("")).toBe(0);
  });

  it("skips leading whitespace", () => {
    expect(skipDirectiveArgPrefix("   hello")).toBe(3);
  });

  it("skips colon after whitespace", () => {
    expect(skipDirectiveArgPrefix("  : hello")).toBe(4);
  });

  it("skips colon without leading whitespace", () => {
    expect(skipDirectiveArgPrefix(": hello")).toBe(2);
  });

  it("skips whitespace after colon", () => {
    expect(skipDirectiveArgPrefix(":   value")).toBe(4);
  });

  it("returns 0 when no prefix to skip", () => {
    expect(skipDirectiveArgPrefix("hello")).toBe(0);
  });

  it("handles colon only", () => {
    expect(skipDirectiveArgPrefix(":")).toBe(1);
  });

  it("handles whitespace only", () => {
    expect(skipDirectiveArgPrefix("   ")).toBe(3);
  });
});

describe("takeDirectiveToken", () => {
  it("returns null for empty string", () => {
    expect(takeDirectiveToken("", 0)).toEqual({ token: null, nextIndex: 0 });
  });

  it("extracts first token from start", () => {
    expect(takeDirectiveToken("hello world", 0)).toEqual({ token: "hello", nextIndex: 6 });
  });

  it("extracts token at offset", () => {
    expect(takeDirectiveToken("hello world", 6)).toEqual({ token: "world", nextIndex: 11 });
  });

  it("skips leading whitespace", () => {
    expect(takeDirectiveToken("   token", 0)).toEqual({ token: "token", nextIndex: 8 });
  });

  it("returns null when past end of string", () => {
    expect(takeDirectiveToken("hi", 5)).toEqual({ token: null, nextIndex: 5 });
  });

  it("returns null when only whitespace remains", () => {
    expect(takeDirectiveToken("hello   ", 5)).toEqual({ token: null, nextIndex: 8 });
  });

  it("trims trailing whitespace in nextIndex", () => {
    const result = takeDirectiveToken("one   two", 0);
    expect(result).toEqual({ token: "one", nextIndex: 6 });
  });

  it("handles single-char token", () => {
    expect(takeDirectiveToken("a b", 0)).toEqual({ token: "a", nextIndex: 2 });
  });
});
