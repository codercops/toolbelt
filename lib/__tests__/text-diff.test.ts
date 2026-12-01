import { describe, expect, it } from "vitest";
import {
  DIFF_INPUT_LIMIT,
  diffLines,
  diffWords,
  pairChangedLines,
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
  });

  it("ignores whitespace differences when asked", () => {
    const result = diffLines("alpha\n  beta  \ngamma", "alpha\nbeta\ngamma", { ignoreWhitespace: true });
    expect(result.added).toBe(0);
    expect(result.removed).toBe(0);
    expect(result.lines[1]).toMatchObject({ type: "equal", text: "  beta  " });
    expect(diffLines("alpha\n  beta  \ngamma", "alpha\nbeta\ngamma").removed).toBe(1);
  });

  it("ignores all whitespace when asked, like diff -w", () => {
    expect(diffLines("f(a,b)", "f(a, b)", { ignoreWhitespace: true }).removed).toBe(0);
    expect(diffLines("  beta", "beta", { ignoreWhitespace: true }).removed).toBe(0);
    expect(diffLines("f(a,b)", "f(a, b)").removed).toBe(1);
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

  it("flags the fallback when the edit distance exceeds the trace cap", () => {
    const lines = Array.from({ length: 5000 }, (_, i) => `line ${i + 1}`);
    const changed = [...lines];
    for (let i = 3; i < 5000; i += 4) changed[i] = `line ${i + 1} changed`;
    const result = diffLines(`${lines.join("\n")}\n`, `${changed.join("\n")}\n`);
    expect(result.approximate).toBe(true);
    expect(result.added).toBe(4997);
    expect(result.removed).toBe(4997);
  });

  it("does not flag a small scattered diff as approximate", () => {
    const result = diffLines("a\nb\nc\nd", "a\nB\nc\nD");
    expect(result.approximate).toBe(false);
    expect(result.added).toBe(2);
    expect(result.removed).toBe(2);
  });
});

describe("pairChangedLines", () => {
  it("pairs changed lines in order when a block has equal counts", () => {
    const { lines } = diffLines("name=alice\nport=80\n", "name=bob\nport=8080\n");
    expect([...pairChangedLines(lines)]).toEqual([
      [0, 2],
      [1, 3],
    ]);
  });

  it("pairs a single changed line", () => {
    const { lines } = diffLines("alpha\nbeta\ngamma", "alpha\nBETA\ngamma");
    expect([...pairChangedLines(lines)]).toEqual([[1, 2]]);
  });

  it("skips blocks with unequal removed and added counts", () => {
    const { lines } = diffLines("a\nb\nc", "a\nB\nC\nD");
    expect([...pairChangedLines(lines)]).toEqual([]);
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

  it("keeps the newline in the key when Ignore whitespace is on", () => {
    const result = diffLines("a\nb", "a\nb\nc\n", { ignoreWhitespace: true });
    expect(result.lines).toEqual([
      { type: "equal", text: "a", originalLine: 1, changedLine: 1 },
      { type: "removed", text: "b", originalLine: 2 },
      { type: "added", text: "b", changedLine: 2 },
      { type: "added", text: "c", changedLine: 3 },
    ]);
    expect(unifiedDiff(result)).toBe(
      [
        "--- original",
        "+++ changed",
        "@@ -1,2 +1,3 @@",
        " a",
        "-b",
        "\\ No newline at end of file",
        "+b",
        "+c",
        "",
      ].join("\n")
    );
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

  it("keeps a combining accent with its base letter", () => {
    expect(diffWords("café", "cafe")).toEqual([
      { type: "removed", text: "café" },
      { type: "added", text: "cafe" },
    ]);
  });

  it("keeps a Devanagari word whole", () => {
    expect(diffWords("नमस्ते", "नमस्ता")).toEqual([
      { type: "removed", text: "नमस्ते" },
      { type: "added", text: "नमस्ता" },
    ]);
  });

  it("diffs a long single line quickly", () => {
    // A ~407k-character minified JSON line is ~150k tokens; building the edit
    // script with unshift took ~3.8 s on this machine, push plus one reverse()
    // takes under a second. The 2 s bound keeps the test stable on slow
    // runners while still failing on the old quadratic code.
    const segment = (v: number) => `{"k${v}":${v},"x":"${"y".repeat(20)}"}`;
    const aParts: string[] = [];
    const bParts: string[] = [];
    for (let i = 0; i < 9800; i++) {
      aParts.push(segment(i));
      bParts.push(segment(i === 4900 ? 999999 : i));
    }
    const start = performance.now();
    const words = diffWords(`[${aParts.join(",")}]`, `[${bParts.join(",")}]`);
    expect(performance.now() - start).toBeLessThan(2000);
    expect(words.some((word) => word.type === "removed" && word.text.includes("4900"))).toBe(true);
  });
});
