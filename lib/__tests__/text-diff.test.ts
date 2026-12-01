import { describe, expect, it } from "vitest";
import {
  DIFF_INPUT_LIMIT,
  detectLineEndings,
  diffLines,
  diffWords,
  unifiedDiff,
} from "../text-diff";

describe("diffLines", () => {
  it("reports no changes for identical inputs", () => {
    const result = diffLines("alpha\nbeta\ngamma", "alpha\nbeta\ngamma");
    expect(result.errors).toEqual([]);
    expect(result.added).toBe(0);
    expect(result.removed).toBe(0);
    expect(result.equal).toBe(3);
    expect(result.lines).toEqual([
      { type: "equal", text: "alpha", originalLine: 1, changedLine: 1 },
      { type: "equal", text: "beta", originalLine: 2, changedLine: 2 },
      { type: "equal", text: "gamma", originalLine: 3, changedLine: 3 },
    ]);
  });

  it("reports a line added at the start", () => {
    const result = diffLines("beta\ngamma", "alpha\nbeta\ngamma");
    expect(result.lines).toEqual([
      { type: "added", text: "alpha", changedLine: 1 },
      { type: "equal", text: "beta", originalLine: 1, changedLine: 2 },
      { type: "equal", text: "gamma", originalLine: 2, changedLine: 3 },
    ]);
  });

  it("reports a line added in the middle", () => {
    const result = diffLines("alpha\ngamma", "alpha\nbeta\ngamma");
    expect(result.lines).toEqual([
      { type: "equal", text: "alpha", originalLine: 1, changedLine: 1 },
      { type: "added", text: "beta", changedLine: 2 },
      { type: "equal", text: "gamma", originalLine: 2, changedLine: 3 },
    ]);
  });

  it("reports a line added at the end", () => {
    const result = diffLines("alpha\nbeta\n", "alpha\nbeta\ngamma\n");
    expect(result.lines).toEqual([
      { type: "equal", text: "alpha", originalLine: 1, changedLine: 1 },
      { type: "equal", text: "beta", originalLine: 2, changedLine: 2 },
      { type: "added", text: "gamma", changedLine: 3 },
    ]);
  });

  it("reports a removed line", () => {
    const result = diffLines("alpha\nbeta\ngamma", "alpha\ngamma");
    expect(result.lines).toEqual([
      { type: "equal", text: "alpha", originalLine: 1, changedLine: 1 },
      { type: "removed", text: "beta", originalLine: 2 },
      { type: "equal", text: "gamma", originalLine: 3, changedLine: 2 },
    ]);
    expect(result.removed).toBe(1);
  });

  it("reports a changed line as one removal plus one addition", () => {
    const result = diffLines("alpha\nbeta\ngamma", "alpha\nBETA\ngamma");
    expect(result.lines).toEqual([
      { type: "equal", text: "alpha", originalLine: 1, changedLine: 1 },
      { type: "removed", text: "beta", originalLine: 2 },
      { type: "added", text: "BETA", changedLine: 2 },
      { type: "equal", text: "gamma", originalLine: 3, changedLine: 3 },
    ]);
  });

  it("handles empty against non-empty in both directions", () => {
    expect(diffLines("", "x\ny").lines).toEqual([
      { type: "added", text: "x", changedLine: 1 },
      { type: "added", text: "y", changedLine: 2 },
    ]);
    expect(diffLines("x\ny", "").lines).toEqual([
      { type: "removed", text: "x", originalLine: 1 },
      { type: "removed", text: "y", originalLine: 2 },
    ]);
    expect(diffLines("", "").lines).toEqual([]);
  });

  it("treats CRLF and LF as the same line ending", () => {
    const result = diffLines("alpha\r\nbeta\r\ngamma\r\n", "alpha\nbeta\ngamma\n");
    expect(result.added).toBe(0);
    expect(result.removed).toBe(0);
    expect(result.equal).toBe(3);
    expect(detectLineEndings("alpha\r\nbeta\r\n")).toBe("crlf");
    expect(detectLineEndings("alpha\nbeta\n")).toBe("lf");
    expect(detectLineEndings("")).toBe("none");
    expect(detectLineEndings("alpha\r\nbeta\n")).toBe("mixed");
  });

  it("ignores whitespace differences when asked", () => {
    const result = diffLines("alpha\n  beta  \ngamma", "alpha\nbeta\ngamma", { ignoreWhitespace: true });
    expect(result.added).toBe(0);
    expect(result.removed).toBe(0);
    expect(result.lines[1]).toMatchObject({ type: "equal", text: "  beta  " });
    expect(diffLines("alpha\n  beta  \ngamma", "alpha\nbeta\ngamma").removed).toBe(1);
  });

  it("ignores case differences when asked", () => {
    const result = diffLines("Alpha\nBeta", "ALPHA\nbeta", { ignoreCase: true });
    expect(result.added).toBe(0);
    expect(result.removed).toBe(0);
    expect(diffLines("Alpha\nBeta", "ALPHA\nbeta").removed).toBe(2);
  });

  it("diffs lines with emoji and combining accents", () => {
    const result = diffLines("hello 👋\ncafé", "hello 👋\ncafe\nbye 🎉");
    expect(result.lines).toEqual([
      { type: "equal", text: "hello 👋", originalLine: 1, changedLine: 1 },
      { type: "removed", text: "café", originalLine: 2 },
      { type: "added", text: "cafe", changedLine: 2 },
      { type: "added", text: "bye 🎉", changedLine: 3 },
    ]);
  });

  it("rejects input past the limit with a clear message", () => {
    const big = "x".repeat(DIFF_INPUT_LIMIT + 1);
    const result = diffLines(big, "small");
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toContain("Original");
    expect(result.errors[0]).toContain(DIFF_INPUT_LIMIT.toLocaleString("en-US"));
    expect(result.lines).toEqual([]);
    expect(diffLines("small", big).errors[0]).toContain("Changed");
  });

  it("finds the minimal edit for repeated lines", () => {
    const result = diffLines("a\na\na\nb", "a\nb");
    expect(result.removed).toBe(2);
    expect(result.added).toBe(0);
    expect(result.equal).toBe(2);
  });
});

describe("unifiedDiff", () => {
  it("matches diff -u output byte-for-byte for a fixed example", () => {
    const original = "alpha\nbeta\ngamma\ndelta\nepsilon\n";
    const changed = "alpha\nbeta changed\ngamma\nzeta\nepsilon\neta\n";
    const expected = [
      "--- original",
      "+++ changed",
      "@@ -1,5 +1,6 @@",
      " alpha",
      "-beta",
      "+beta changed",
      " gamma",
      "-delta",
      "+zeta",
      " epsilon",
      "+eta",
      "",
    ].join("\n");
    expect(unifiedDiff(diffLines(original, changed))).toBe(expected);
  });

  it("marks a missing trailing newline like diff -u", () => {
    const expected = [
      "--- original",
      "+++ changed",
      "@@ -1,2 +1,2 @@",
      " a",
      "-b",
      "\\ No newline at end of file",
      "+b",
      "",
    ].join("\n");
    expect(unifiedDiff(diffLines("a\nb", "a\nb\n"))).toBe(expected);
  });

  it("renders an empty file against a one-line file like diff -u", () => {
    const expected = ["--- original", "+++ changed", "@@ -0,0 +1 @@", "+x", ""].join("\n");
    expect(unifiedDiff(diffLines("", "x\n"))).toBe(expected);
  });

  it("returns an empty string for identical inputs, like diff -u", () => {
    expect(unifiedDiff(diffLines("a\nb\n", "a\nb\n"))).toBe("");
  });

  it("splits hunks that are far apart when context is 3", () => {
    const original = Array.from({ length: 20 }, (_, i) => `line ${i + 1}`).join("\n") + "\n";
    const changed = original.replace("line 2", "line 2 changed").replace("line 19", "line 19 changed");
    const out = unifiedDiff(diffLines(original, changed), { context: 3 });
    expect(out).toContain("@@ -1,5 +1,5 @@");
    expect(out).toContain("@@ -16,5 +16,5 @@");
  });
});

describe("diffWords", () => {
  it("marks only the changed words inside a line", () => {
    expect(diffWords("the quick brown fox", "the quick red fox")).toEqual([
      { type: "equal", text: "the quick " },
      { type: "removed", text: "brown" },
      { type: "added", text: "red" },
      { type: "equal", text: " fox" },
    ]);
  });

  it("keeps emoji and punctuation as single tokens", () => {
    expect(diffWords("hello 👋!", "hello 🎉!")).toEqual([
      { type: "equal", text: "hello " },
      { type: "removed", text: "👋" },
      { type: "added", text: "🎉" },
      { type: "equal", text: "!" },
    ]);
  });
});
