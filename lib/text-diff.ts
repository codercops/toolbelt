// Line-based text diff: Myers' greedy O(ND) algorithm with a V-array trace,
// so two similar files diff quickly and no full NxM table is ever built.
// Pure functions only: no React, no DOM.

export const DIFF_INPUT_LIMIT = 500_000;

export type DiffLineType = "equal" | "added" | "removed";

export interface DiffLine {
  type: DiffLineType;
  text: string;
  /** 1-based line number in the original, present for equal and removed lines. */
  originalLine?: number;
  /** 1-based line number in the changed text, present for equal and added lines. */
  changedLine?: number;
}

export interface DiffResult {
  lines: DiffLine[];
  added: number;
  removed: number;
  equal: number;
  errors: string[];
  originalEndsWithNewline: boolean;
  changedEndsWithNewline: boolean;
}

export interface DiffOptions {
  ignoreWhitespace?: boolean;
  ignoreCase?: boolean;
}

export type LineEnding = "lf" | "crlf" | "mixed" | "none";

// Memory guard for the V-array trace: the trace holds about (D + 1)^2 entries,
// so a near-total rewrite of a long file falls back to a single remove-all /
// add-all block instead of growing without bound. The fallback is still a
// valid diff, just not minimal. Scattered changes keep D small and never hit it.
const MAX_TRACE_DISTANCE = 2000;

function splitLines(text: string): { lines: string[]; endsWithNewline: boolean } {
  if (text === "") return { lines: [], endsWithNewline: true };
  const endsWithNewline = text.endsWith("\n");
  const parts = text.split(/\r\n|\n/);
  if (endsWithNewline) parts.pop();
  return { lines: parts, endsWithNewline };
}

export function detectLineEndings(text: string): LineEnding {
  const hasCrlf = text.includes("\r\n");
  const hasLf = text.replace(/\r\n/g, "").includes("\n");
  if (hasCrlf && hasLf) return "mixed";
  if (hasCrlf) return "crlf";
  if (hasLf) return "lf";
  return "none";
}

function comparisonKey(line: string, options: DiffOptions): string {
  let key = line;
  // Match diff -b: runs of whitespace count as one space, edges are ignored.
  if (options.ignoreWhitespace) key = key.replace(/\s+/g, " ").trim();
  if (options.ignoreCase) key = key.toLowerCase();
  return key;
}

interface EditOp {
  type: "equal" | "added" | "removed";
  aIndex: number;
  bIndex: number;
}

// Myers' greedy algorithm. `a` and `b` are the sequences to compare (already
// reduced to comparison keys). Returns the minimal edit script, or a coarse
// remove-all / add-all script when the edit distance exceeds the trace cap.
function myersOps(a: string[], b: string[]): EditOp[] {
  const n = a.length;
  const m = b.length;
  if (n === 0) return b.map((_, i) => ({ type: "added" as const, aIndex: -1, bIndex: i }));
  if (m === 0) return a.map((_, i) => ({ type: "removed" as const, aIndex: i, bIndex: -1 }));

  const max = n + m;
  const offset = max;
  const v = new Int32Array(2 * max + 1);
  const trace: Int32Array[] = [];
  let foundD = -1;

  for (let d = 0; d <= max; d++) {
    if (d > MAX_TRACE_DISTANCE) {
      return [
        ...a.map((_, i) => ({ type: "removed" as const, aIndex: i, bIndex: -1 })),
        ...b.map((_, i) => ({ type: "added" as const, aIndex: -1, bIndex: i })),
      ];
    }
    const vd = new Int32Array(2 * d + 1);
    let done = false;
    for (let k = -d; k <= d; k += 2) {
      let x: number;
      if (k === -d || (k !== d && v[k - 1 + offset] < v[k + 1 + offset])) {
        x = v[k + 1 + offset];
      } else {
        x = v[k - 1 + offset] + 1;
      }
      let y = x - k;
      while (x < n && y < m && a[x] === b[y]) {
        x++;
        y++;
      }
      vd[k + d] = x;
      v[k + offset] = x;
      if (x >= n && y >= m) {
        foundD = d;
        done = true;
        break;
      }
    }
    trace.push(vd);
    if (done) break;
  }

  const ops: EditOp[] = [];
  let x = n;
  let y = m;
  for (let d = foundD; d > 0; d--) {
    const vPrev = trace[d - 1];
    const k = x - y;
    const prevK =
      k === -d || (k !== d && vPrev[k - 1 + d - 1] < vPrev[k + 1 + d - 1]) ? k + 1 : k - 1;
    const prevX = vPrev[prevK + d - 1];
    const prevY = prevX - prevK;
    while (x > prevX && y > prevY) {
      ops.unshift({ type: "equal", aIndex: x - 1, bIndex: y - 1 });
      x--;
      y--;
    }
    if (x === prevX) {
      ops.unshift({ type: "added", aIndex: -1, bIndex: y - 1 });
      y--;
    } else {
      ops.unshift({ type: "removed", aIndex: x - 1, bIndex: -1 });
      x--;
    }
  }
  while (x > 0 && y > 0) {
    ops.unshift({ type: "equal", aIndex: x - 1, bIndex: y - 1 });
    x--;
    y--;
  }
  return orderRemovalsFirst(ops);
}

// Within each maximal run of changed lines, list every removal before every
// addition, as diff does. The run still removes and adds the same lines, so
// the script stays minimal and valid; only the presentation order changes.
function orderRemovalsFirst(ops: EditOp[]): EditOp[] {
  const out: EditOp[] = [];
  let i = 0;
  while (i < ops.length) {
    if (ops[i].type === "equal") {
      out.push(ops[i]);
      i++;
      continue;
    }
    let j = i;
    while (j < ops.length && ops[j].type !== "equal") j++;
    const block = ops.slice(i, j);
    out.push(...block.filter((op) => op.type === "removed"));
    out.push(...block.filter((op) => op.type === "added"));
    i = j;
  }
  return out;
}

export function diffLines(original: string, changed: string, options: DiffOptions = {}): DiffResult {
  const errors: string[] = [];
  if (original.length > DIFF_INPUT_LIMIT) {
    errors.push(`Original: input exceeds ${DIFF_INPUT_LIMIT.toLocaleString("en-US")} characters.`);
  }
  if (changed.length > DIFF_INPUT_LIMIT) {
    errors.push(`Changed: input exceeds ${DIFF_INPUT_LIMIT.toLocaleString("en-US")} characters.`);
  }
  const { lines: aLines, endsWithNewline: originalEndsWithNewline } = splitLines(original);
  const { lines: bLines, endsWithNewline: changedEndsWithNewline } = splitLines(changed);
  if (errors.length) {
    return {
      lines: [],
      added: 0,
      removed: 0,
      equal: 0,
      errors,
      originalEndsWithNewline,
      changedEndsWithNewline,
    };
  }

  // A line's identity includes its terminator, as in diff: "42\n" is not the
  // same line as a final "42" with no trailing newline. Only the last line of
  // a file without a trailing newline lacks the marker.
  const terminator = (index: number, count: number, endsWithNewline: boolean): string =>
    index === count - 1 && !endsWithNewline ? "" : "\n";
  const aKeys = aLines.map(
    (line, i) => comparisonKey(line, options) + terminator(i, aLines.length, originalEndsWithNewline)
  );
  const bKeys = bLines.map(
    (line, i) => comparisonKey(line, options) + terminator(i, bLines.length, changedEndsWithNewline)
  );

  // Trim the common prefix and suffix first: they need no search at all.
  let prefix = 0;
  while (prefix < aKeys.length && prefix < bKeys.length && aKeys[prefix] === bKeys[prefix]) prefix++;
  let suffix = 0;
  while (
    suffix < aKeys.length - prefix &&
    suffix < bKeys.length - prefix &&
    aKeys[aKeys.length - 1 - suffix] === bKeys[bKeys.length - 1 - suffix]
  ) {
    suffix++;
  }

  const midOps = myersOps(
    aKeys.slice(prefix, aKeys.length - suffix),
    bKeys.slice(prefix, bKeys.length - suffix)
  );

  const lines: DiffLine[] = [];
  let originalLine = 1;
  let changedLine = 1;
  for (let i = 0; i < prefix; i++) {
    lines.push({ type: "equal", text: aLines[i], originalLine: originalLine++, changedLine: changedLine++ });
  }
  for (const op of midOps) {
    if (op.type === "equal") {
      lines.push({
        type: "equal",
        text: aLines[prefix + op.aIndex],
        originalLine: originalLine++,
        changedLine: changedLine++,
      });
    } else if (op.type === "removed") {
      lines.push({ type: "removed", text: aLines[prefix + op.aIndex], originalLine: originalLine++ });
    } else {
      lines.push({ type: "added", text: bLines[prefix + op.bIndex], changedLine: changedLine++ });
    }
  }
  for (let i = 0; i < suffix; i++) {
    const index = aLines.length - suffix + i;
    lines.push({ type: "equal", text: aLines[index], originalLine: originalLine++, changedLine: changedLine++ });
  }

  return {
    lines,
    added: lines.filter((line) => line.type === "added").length,
    removed: lines.filter((line) => line.type === "removed").length,
    equal: lines.filter((line) => line.type === "equal").length,
    errors,
    originalEndsWithNewline,
    changedEndsWithNewline,
  };
}

// Renders exactly what `diff -u` prints (with the labels "original" and
// "changed" instead of file names), so the output can be saved as a patch.
export function unifiedDiff(result: DiffResult, options: { context?: number } = {}): string {
  const context = options.context ?? 3;
  const lines = result.lines;
  const out: string[] = ["--- original", "+++ changed"];
  const totalOriginal = lines.reduce((n, line) => n + (line.originalLine !== undefined ? 1 : 0), 0);
  const totalChanged = lines.reduce((n, line) => n + (line.changedLine !== undefined ? 1 : 0), 0);

  const changes: number[] = [];
  lines.forEach((line, i) => {
    if (line.type !== "equal") changes.push(i);
  });
  // Like diff, identical inputs produce no output at all.
  if (changes.length === 0) return "";

  interface Hunk {
    start: number;
    end: number;
  }
  const hunks: Hunk[] = [];
  let hunkStart = Math.max(0, changes[0] - context);
  let hunkEnd = Math.min(lines.length, changes[0] + context + 1);
  let lastChange = changes[0];
  for (let c = 1; c < changes.length; c++) {
    const index = changes[c];
    if (index - lastChange - 1 <= 2 * context) {
      hunkEnd = Math.min(lines.length, index + context + 1);
    } else {
      hunks.push({ start: hunkStart, end: hunkEnd });
      hunkStart = Math.max(0, index - context);
      hunkEnd = Math.min(lines.length, index + context + 1);
    }
    lastChange = index;
  }
  hunks.push({ start: hunkStart, end: hunkEnd });

  for (const hunk of hunks) {
    let origBefore = 0;
    let changedBefore = 0;
    for (let i = 0; i < hunk.start; i++) {
      if (lines[i].originalLine !== undefined) origBefore++;
      if (lines[i].changedLine !== undefined) changedBefore++;
    }
    let origCount = 0;
    let changedCount = 0;
    for (let i = hunk.start; i < hunk.end; i++) {
      if (lines[i].originalLine !== undefined) origCount++;
      if (lines[i].changedLine !== undefined) changedCount++;
    }
    const origRange =
      origCount === 1 ? `${origBefore + 1}` : `${origBefore + (origCount === 0 ? 0 : 1)},${origCount}`;
    const changedRange =
      changedCount === 1 ? `${changedBefore + 1}` : `${changedBefore + (changedCount === 0 ? 0 : 1)},${changedCount}`;
    out.push(`@@ -${origRange} +${changedRange} @@`);
    for (let i = hunk.start; i < hunk.end; i++) {
      const line = lines[i];
      out.push(`${line.type === "equal" ? " " : line.type === "removed" ? "-" : "+"}${line.text}`);
      const isLastOriginal = line.originalLine !== undefined && line.originalLine === totalOriginal;
      const isLastChanged = line.changedLine !== undefined && line.changedLine === totalChanged;
      if (isLastOriginal && !result.originalEndsWithNewline) {
        out.push("\\ No newline at end of file");
      } else if (isLastChanged && !result.changedEndsWithNewline) {
        out.push("\\ No newline at end of file");
      }
    }
  }
  return `${out.join("\n")}\n`;
}

export interface WordDiff {
  type: "equal" | "added" | "removed";
  text: string;
}

// Word-level diff for in-line highlighting inside a changed line. Tokens are
// words, whitespace runs, or single symbols, so emoji stay whole code points.
export function diffWords(a: string, b: string): WordDiff[] {
  const tokenize = (text: string): string[] => text.match(/\w+|\s+|./gu) ?? [];
  const aTokens = tokenize(a);
  const bTokens = tokenize(b);
  const ops = myersOps(aTokens, bTokens);
  const out: WordDiff[] = [];
  for (const op of ops) {
    const text = op.type === "added" ? bTokens[op.bIndex] : aTokens[op.aIndex];
    const last = out[out.length - 1];
    if (last && last.type === op.type) {
      last.text += text;
    } else {
      out.push({ type: op.type, text });
    }
  }
  return out;
}
