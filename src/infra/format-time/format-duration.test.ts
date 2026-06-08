import { describe, expect, it } from "vitest";
import {
  formatDurationCompact,
  formatDurationHuman,
  formatDurationPrecise,
  formatDurationSeconds,
} from "./format-duration.js";

describe("formatDurationSeconds", () => {
  it("formats milliseconds to seconds", () => {
    expect(formatDurationSeconds(1500)).toBe("1.5s");
  });

  it("formats zero ms", () => {
    expect(formatDurationSeconds(0)).toBe("0s");
  });

  it("strips trailing zeros", () => {
    expect(formatDurationSeconds(2000)).toBe("2s");
  });

  it("respects decimals option", () => {
    expect(formatDurationSeconds(1555, { decimals: 2 })).toBe("1.55s");
  });

  it("uses 'seconds' unit", () => {
    expect(formatDurationSeconds(3000, { unit: "seconds" })).toBe("3 seconds");
  });

  it("returns 'unknown' for non-finite values", () => {
    expect(formatDurationSeconds(Infinity)).toBe("unknown");
    expect(formatDurationSeconds(NaN)).toBe("unknown");
  });

  it("clamps negative to 0", () => {
    expect(formatDurationSeconds(-100)).toBe("0s");
  });
});

describe("formatDurationPrecise", () => {
  it("shows ms for sub-second durations", () => {
    expect(formatDurationPrecise(500)).toBe("500ms");
  });

  it("shows seconds for 1s+", () => {
    expect(formatDurationPrecise(1500)).toBe("1.5s");
  });

  it("returns 'unknown' for non-finite", () => {
    expect(formatDurationPrecise(NaN)).toBe("unknown");
  });

  it("uses 2 decimals by default for seconds", () => {
    expect(formatDurationPrecise(1234)).toBe("1.23s");
  });
});

describe("formatDurationCompact", () => {
  it("returns undefined for null", () => {
    expect(formatDurationCompact(null)).toBeUndefined();
  });

  it("returns undefined for undefined", () => {
    expect(formatDurationCompact(undefined)).toBeUndefined();
  });

  it("returns undefined for zero", () => {
    expect(formatDurationCompact(0)).toBeUndefined();
  });

  it("returns undefined for negative", () => {
    expect(formatDurationCompact(-100)).toBeUndefined();
  });

  it("returns ms for sub-second", () => {
    expect(formatDurationCompact(500)).toBe("500ms");
  });

  it("formats seconds only", () => {
    expect(formatDurationCompact(45_000)).toBe("45s");
  });

  it("formats minutes and seconds", () => {
    expect(formatDurationCompact(125_000)).toBe("2m5s");
  });

  it("formats hours and minutes", () => {
    expect(formatDurationCompact(5_400_000)).toBe("1h30m");
  });

  it("omits trailing zero components", () => {
    expect(formatDurationCompact(60_000)).toBe("1m");
    expect(formatDurationCompact(3_600_000)).toBe("1h");
  });

  it("formats days and hours", () => {
    expect(formatDurationCompact(90_000_000)).toBe("1d1h");
  });

  it("formats days only when no remaining hours", () => {
    expect(formatDurationCompact(86_400_000)).toBe("1d");
  });

  it("adds space when spaced option is set", () => {
    expect(formatDurationCompact(125_000, { spaced: true })).toBe("2m 5s");
    expect(formatDurationCompact(5_400_000, { spaced: true })).toBe("1h 30m");
  });

  it("returns undefined for NaN", () => {
    expect(formatDurationCompact(NaN)).toBeUndefined();
  });
});

describe("formatDurationHuman", () => {
  it("returns fallback for null", () => {
    expect(formatDurationHuman(null)).toBe("n/a");
  });

  it("returns custom fallback", () => {
    expect(formatDurationHuman(null, "unknown")).toBe("unknown");
  });

  it("returns ms for sub-second", () => {
    expect(formatDurationHuman(500)).toBe("500ms");
  });

  it("returns seconds", () => {
    expect(formatDurationHuman(5_000)).toBe("5s");
  });

  it("returns minutes", () => {
    expect(formatDurationHuman(120_000)).toBe("2m");
  });

  it("returns hours", () => {
    expect(formatDurationHuman(7_200_000)).toBe("2h");
  });

  it("returns days", () => {
    expect(formatDurationHuman(172_800_000)).toBe("2d");
  });

  it("returns fallback for negative", () => {
    expect(formatDurationHuman(-1)).toBe("n/a");
  });

  it("returns fallback for NaN", () => {
    expect(formatDurationHuman(NaN)).toBe("n/a");
  });
});
