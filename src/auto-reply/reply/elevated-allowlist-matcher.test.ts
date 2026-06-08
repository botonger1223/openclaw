import { describe, expect, it } from "vitest";
import {
  addFormattedTokens,
  buildMutableTokens,
  matchesFormattedTokens,
  matchesMutableTokens,
  parseExplicitElevatedAllowEntry,
  stripSenderPrefix,
} from "./elevated-allowlist-matcher.js";

describe("stripSenderPrefix", () => {
  it("returns empty string for undefined", () => {
    expect(stripSenderPrefix(undefined)).toBe("");
  });

  it("returns empty string for empty string", () => {
    expect(stripSenderPrefix("")).toBe("");
  });

  it("strips known channel prefix", () => {
    expect(stripSenderPrefix("telegram:12345")).toBe("12345");
  });

  it("strips user prefix", () => {
    expect(stripSenderPrefix("user:alice")).toBe("alice");
  });

  it("strips group prefix case-insensitively", () => {
    expect(stripSenderPrefix("Group:mygroup")).toBe("mygroup");
  });

  it("preserves value without known prefix", () => {
    expect(stripSenderPrefix("plain-value")).toBe("plain-value");
  });

  it("trims whitespace", () => {
    expect(stripSenderPrefix("  telegram:123  ")).toBe("123");
  });
});

describe("parseExplicitElevatedAllowEntry", () => {
  it("returns null for entries without colon", () => {
    expect(parseExplicitElevatedAllowEntry("nocolon")).toBeNull();
  });

  it("returns null for unknown field", () => {
    expect(parseExplicitElevatedAllowEntry("unknown:value")).toBeNull();
  });

  it("returns null for empty value after colon", () => {
    expect(parseExplicitElevatedAllowEntry("id:")).toBeNull();
  });

  it("parses id field", () => {
    expect(parseExplicitElevatedAllowEntry("id:12345")).toEqual({
      field: "id",
      value: "12345",
    });
  });

  it("parses from field", () => {
    expect(parseExplicitElevatedAllowEntry("from:+1234567890")).toEqual({
      field: "from",
      value: "+1234567890",
    });
  });

  it("parses name field case-insensitively", () => {
    expect(parseExplicitElevatedAllowEntry("Name:Alice")).toEqual({
      field: "name",
      value: "Alice",
    });
  });

  it("parses tag field", () => {
    expect(parseExplicitElevatedAllowEntry("tag:admin")).toEqual({
      field: "tag",
      value: "admin",
    });
  });

  it("trims field and value whitespace", () => {
    expect(parseExplicitElevatedAllowEntry("  username : alice  ")).toEqual({
      field: "username",
      value: "alice",
    });
  });

  it("returns null when separator is at position 0", () => {
    expect(parseExplicitElevatedAllowEntry(":value")).toBeNull();
  });
});

describe("buildMutableTokens", () => {
  it("returns empty set for undefined", () => {
    expect(buildMutableTokens(undefined).size).toBe(0);
  });

  it("returns empty set for empty string", () => {
    expect(buildMutableTokens("").size).toBe(0);
  });

  it("includes original and normalized tokens", () => {
    const tokens = buildMutableTokens("Alice");
    expect(tokens.has("Alice")).toBe(true);
    expect(tokens.has("alice")).toBe(true);
  });

  it("includes slug variant", () => {
    const tokens = buildMutableTokens("@Alice_Bob");
    expect(tokens.size).toBeGreaterThan(0);
  });
});

describe("matchesMutableTokens", () => {
  it("returns false for empty value", () => {
    const tokens = buildMutableTokens("Alice");
    expect(matchesMutableTokens("", tokens)).toBe(false);
  });

  it("returns false for empty token set", () => {
    expect(matchesMutableTokens("Alice", new Set())).toBe(false);
  });

  it("matches exact token", () => {
    const tokens = buildMutableTokens("alice");
    expect(matchesMutableTokens("alice", tokens)).toBe(true);
  });

  it("matches case-insensitively", () => {
    const tokens = buildMutableTokens("Alice");
    expect(matchesMutableTokens("alice", tokens)).toBe(true);
  });

  it("does not match unrelated value", () => {
    const tokens = buildMutableTokens("alice");
    expect(matchesMutableTokens("bob", tokens)).toBe(false);
  });
});

describe("addFormattedTokens", () => {
  it("adds formatted values to the set", () => {
    const tokens = new Set<string>();
    addFormattedTokens({
      formatAllowFrom: (vals) => vals.map((v) => v.toUpperCase()),
      values: ["hello"],
      tokens,
    });
    expect(tokens.has("HELLO")).toBe(true);
    expect(tokens.has("hello")).toBe(true);
  });
});

describe("matchesFormattedTokens", () => {
  it("returns true when value matches formatted tokens", () => {
    const tokens = new Set<string>();
    const formatter = (vals: string[]) => vals.map((v) => v.toLowerCase());
    addFormattedTokens({ formatAllowFrom: formatter, values: ["Alice"], tokens });

    expect(
      matchesFormattedTokens({
        formatAllowFrom: formatter,
        value: "Alice",
        tokens,
      }),
    ).toBe(true);
  });

  it("returns false when value does not match", () => {
    const tokens = new Set<string>();
    const formatter = (vals: string[]) => vals;
    addFormattedTokens({ formatAllowFrom: formatter, values: ["Alice"], tokens });

    expect(
      matchesFormattedTokens({
        formatAllowFrom: formatter,
        value: "Bob",
        tokens,
      }),
    ).toBe(false);
  });

  it("includes stripped prefix when includeStripped is true", () => {
    const tokens = new Set<string>(["12345"]);
    const formatter = (vals: string[]) => vals;

    expect(
      matchesFormattedTokens({
        formatAllowFrom: formatter,
        value: "telegram:12345",
        includeStripped: true,
        tokens,
      }),
    ).toBe(true);
  });
});
