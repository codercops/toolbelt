"use client";

import { Fragment, useDeferredValue, useMemo, useState } from "react";
import { CopyButton } from "@/components/shared/CopyButton";
import {
  DIFF_INPUT_LIMIT,
  diffLines,
  diffWords,
  pairChangedLines,
  unifiedDiff,
  type DiffLine,
  type DiffResult,
  type WordDiff,
} from "@/lib/text-diff";

// Rows are cheap until there are thousands of them, so only the first 500
// render; the unified diff below still shows every change.
const MAX_DISPLAYED_LINES = 500;

function rowTint(type: DiffLine["type"]): string | undefined {
  if (type === "removed") return "color-mix(in srgb, var(--rose) 10%, transparent)";
  if (type === "added") return "color-mix(in srgb, var(--cyan) 10%, transparent)";
  return undefined;
}

function wordTint(type: WordDiff["type"]): string | undefined {
  if (type === "removed") return "color-mix(in srgb, var(--rose) 28%, transparent)";
  if (type === "added") return "color-mix(in srgb, var(--cyan) 28%, transparent)";
  return undefined;
}

function DiffText({ line, words }: { line: DiffLine; words?: WordDiff[] }) {
  if (!words) return <>{line.text}</>;
  return (
    <>
      {words.map((word, i) => (
        <span key={i} style={{ background: wordTint(word.type) }}>
          {word.text}
        </span>
      ))}
    </>
  );
}

// Whether the row for `line` is the last line of its file and that file has
// no trailing newline: the row needs a "\ No newline at end of file" marker
// under it, like the unified diff shows. Without it, a removed "b" and an
// added "b" look identical.
function showsNoNewlineMarker(
  line: DiffLine,
  result: DiffResult,
  totalOriginal: number,
  totalChanged: number
): boolean {
  const isLastOriginal = line.originalLine !== undefined && line.originalLine === totalOriginal;
  const isLastChanged = line.changedLine !== undefined && line.changedLine === totalChanged;
  return (
    (isLastOriginal && !result.originalEndsWithNewline) ||
    (isLastChanged && !result.changedEndsWithNewline)
  );
}

export function TextDiffClient() {
  const [original, setOriginal] = useState("");
  const [changed, setChanged] = useState("");
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(false);
  const [ignoreCase, setIgnoreCase] = useState(false);

  // The diff is deferred so typing in a large paste never blocks the caret.
  const deferredOriginal = useDeferredValue(original);
  const deferredChanged = useDeferredValue(changed);

  const result = useMemo(
    () => diffLines(deferredOriginal, deferredChanged, { ignoreWhitespace, ignoreCase }),
    [deferredOriginal, deferredChanged, ignoreWhitespace, ignoreCase]
  );
  const unified = useMemo(() => unifiedDiff(result), [result]);

  // Word-level highlights for a removed line and the added line that replaced
  // it: the pair is one changed line, so show what changed inside it. Blocks
  // with unequal removed/added counts get no pairs (see pairChangedLines).
  const wordHighlights = useMemo(() => {
    const map = new Map<number, WordDiff[]>();
    for (const [removedIndex, addedIndex] of pairChangedLines(result.lines)) {
      const words = diffWords(result.lines[removedIndex].text, result.lines[addedIndex].text);
      map.set(removedIndex, words.filter((word) => word.type !== "added"));
      map.set(addedIndex, words.filter((word) => word.type !== "removed"));
    }
    return map;
  }, [result]);

  const hasInput = original.length > 0 || changed.length > 0;
  const identical = hasInput && result.errors.length === 0 && result.added === 0 && result.removed === 0;
  const totalOriginal = result.equal + result.removed;
  const totalChanged = result.equal + result.added;
  const visibleLines = result.lines.slice(0, MAX_DISPLAYED_LINES);
  const truncated = result.lines.length > MAX_DISPLAYED_LINES;

  return (
    <section className="mx-auto max-w-7xl w-full px-4 sm:px-6 pb-10 space-y-4">
      <div className="card p-4 space-y-4">
        <p className="text-sm text-[var(--fg-muted)]">
          Two texts are compared line by line, in your browser only. Limit: {DIFF_INPUT_LIMIT.toLocaleString("en-US")} characters per input and {MAX_DISPLAYED_LINES} displayed lines.
        </p>
        <div className="flex flex-wrap gap-4 items-center">
          <label className="flex items-center gap-2 text-sm text-[var(--fg)]">
            <input type="checkbox" checked={ignoreWhitespace} onChange={(e) => setIgnoreWhitespace(e.target.checked)} />
            Ignore whitespace
          </label>
          <label className="flex items-center gap-2 text-sm text-[var(--fg)]">
            <input type="checkbox" checked={ignoreCase} onChange={(e) => setIgnoreCase(e.target.checked)} />
            Ignore case
          </label>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setOriginal(changed);
              setChanged(original);
            }}
          >
            Swap inputs
          </button>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <label htmlFor="text-diff-original" className="text-sm font-medium text-[var(--fg)]">
                Original
              </label>
              <span className="font-mono text-[10.5px] text-[var(--fg-dim)]">{original.length} chars</span>
            </div>
            <textarea
              id="text-diff-original"
              value={original}
              onChange={(e) => setOriginal(e.target.value)}
              placeholder={"alpha\nbeta\ngamma"}
              spellCheck={false}
              className="editor-input w-full min-h-40 rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-soft)] p-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--cyan)]"
            />
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <label htmlFor="text-diff-changed" className="text-sm font-medium text-[var(--fg)]">
                Changed
              </label>
              <span className="font-mono text-[10.5px] text-[var(--fg-dim)]">{changed.length} chars</span>
            </div>
            <textarea
              id="text-diff-changed"
              value={changed}
              onChange={(e) => setChanged(e.target.value)}
              placeholder={"alpha\nbeta changed\ngamma"}
              spellCheck={false}
              className="editor-input w-full min-h-40 rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-soft)] p-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--cyan)]"
            />
          </div>
        </div>
        {result.errors.length > 0 && (
          <div role="alert">
            {result.errors.map((error) => (
              <p key={error}>{error}</p>
            ))}
          </div>
        )}
      </div>

      <div className="card p-4 space-y-4" aria-label="Diff result">
        {!hasInput && <p className="text-sm text-[var(--fg-muted)]">Paste text into both boxes to compare.</p>}
        {hasInput && result.errors.length === 0 && (
          <>
            <p role="status" className="text-[var(--fg)]">
              {identical ? (
                "Texts are identical"
              ) : (
                <>
                  <span className="text-[var(--cyan)]">+{result.added}</span>{" "}
                  <span className="text-[var(--rose)]">-{result.removed}</span>{" "}
                  <span className="text-sm text-[var(--fg-muted)]">
                    ({result.added + result.removed} changed {result.added + result.removed === 1 ? "line" : "lines"} of{" "}
                    {result.lines.length})
                  </span>
                </>
              )}
            </p>
            {result.approximate && (
              <p role="status" className="text-sm text-[var(--fg-muted)]">
                Approximate diff: the changes are too scattered to compute exactly, so some unchanged lines may be shown as changed.
              </p>
            )}
            {!identical && truncated && (
              <p role="status" className="text-sm text-[var(--fg-muted)]">
                Results truncated: only the first {MAX_DISPLAYED_LINES} lines are displayed.
              </p>
            )}
            {!identical && (
              <div className="max-h-[460px] overflow-auto rounded-md border border-[var(--hairline)]">
                {visibleLines.map((line, i) => (
                  <Fragment key={`${line.originalLine ?? ""}-${line.changedLine ?? ""}-${i}`}>
                    <div
                      className="flex gap-2 px-2 py-0.5 font-mono text-[13px] leading-[1.7] text-[var(--fg)]"
                      style={{ background: rowTint(line.type) }}
                    >
                      <span aria-hidden="true" className="w-8 shrink-0 text-right text-[var(--fg-muted)]">
                        {line.originalLine ?? ""}
                      </span>
                      <span aria-hidden="true" className="w-8 shrink-0 text-right text-[var(--fg-muted)]">
                        {line.changedLine ?? ""}
                      </span>
                      <span
                        aria-hidden="true"
                        className={
                          line.type === "added" || line.type === "removed"
                            ? "w-4 shrink-0 text-center text-[var(--fg)]"
                            : "w-4 shrink-0 text-center text-[var(--fg-muted)]"
                        }
                      >
                        {line.type === "added" ? "+" : line.type === "removed" ? "-" : " "}
                      </span>
                      <span className="sr-only">
                        {line.type === "added"
                          ? `Added line ${line.changedLine}: `
                          : line.type === "removed"
                            ? `Removed line ${line.originalLine}: `
                            : `Line ${line.originalLine}: `}
                      </span>
                      <code className="whitespace-pre-wrap break-all flex-1">
                        <DiffText line={line} words={wordHighlights.get(i)} />
                      </code>
                    </div>
                    {showsNoNewlineMarker(line, result, totalOriginal, totalChanged) && (
                      <div
                        aria-hidden="true"
                        className="flex gap-2 px-2 py-0.5 font-mono text-[13px] leading-[1.7] text-[var(--fg-muted)]"
                      >
                        <span className="w-8 shrink-0" />
                        <span className="w-8 shrink-0" />
                        <span className="w-4 shrink-0" />
                        <code className="whitespace-pre-wrap break-all flex-1">\ No newline at end of file</code>
                      </div>
                    )}
                  </Fragment>
                ))}
              </div>
            )}
            {!identical && unified && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-[var(--fg)]">Unified diff</h2>
                  <CopyButton value={unified} ariaLabel="Copy unified diff" />
                </div>
                <pre className="max-h-[320px] overflow-auto rounded-md border border-[var(--hairline)] bg-[var(--bg-soft)] p-3 font-mono text-[13px] leading-[1.7] whitespace-pre-wrap break-all text-[var(--fg)]">
                  {unified}
                </pre>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
