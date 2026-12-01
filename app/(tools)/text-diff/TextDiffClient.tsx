"use client";

import { useMemo, useState } from "react";
import { CopyButton } from "@/components/shared/CopyButton";
import {
  DIFF_INPUT_LIMIT,
  detectLineEndings,
  diffLines,
  diffWords,
  unifiedDiff,
  type DiffLine,
  type LineEnding,
  type WordDiff,
} from "@/lib/text-diff";

const ENDING_LABEL: Record<Exclude<LineEnding, "none">, string> = {
  lf: "LF",
  crlf: "CRLF",
  mixed: "mixed",
};

function endingNote(original: LineEnding, changed: LineEnding): string | null {
  if (original === "none" || changed === "none" || original === changed) return null;
  return (
    `Line endings differ: Original uses ${ENDING_LABEL[original]}, Changed uses ${ENDING_LABEL[changed]}. ` +
    "CRLF and LF count as the same ending, so no line is marked changed for that alone."
  );
}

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

export function TextDiffClient() {
  const [original, setOriginal] = useState("");
  const [changed, setChanged] = useState("");
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(false);
  const [ignoreCase, setIgnoreCase] = useState(false);

  const result = useMemo(
    () => diffLines(original, changed, { ignoreWhitespace, ignoreCase }),
    [original, changed, ignoreWhitespace, ignoreCase]
  );
  const unified = useMemo(() => unifiedDiff(result), [result]);
  const note = endingNote(detectLineEndings(original), detectLineEndings(changed));

  // Word-level highlights for a removed line directly followed by an added
  // line: the pair is one changed line, so show what changed inside it.
  const wordHighlights = useMemo(() => {
    const map = new Map<number, WordDiff[]>();
    for (let i = 0; i + 1 < result.lines.length; i++) {
      const first = result.lines[i];
      const second = result.lines[i + 1];
      if (first.type === "removed" && second.type === "added") {
        const words = diffWords(first.text, second.text);
        map.set(i, words.filter((word) => word.type !== "added"));
        map.set(i + 1, words.filter((word) => word.type !== "removed"));
      }
    }
    return map;
  }, [result]);

  const hasInput = original.length > 0 || changed.length > 0;
  const identical = hasInput && result.errors.length === 0 && result.added === 0 && result.removed === 0;

  return (
    <section className="mx-auto max-w-7xl w-full px-4 sm:px-6 pb-10 space-y-4">
      <div className="card p-4 space-y-4">
        <p className="text-sm text-[var(--fg-muted)]">
          Two texts are compared line by line, in your browser only. Limit: {DIFF_INPUT_LIMIT.toLocaleString("en-US")} characters per input.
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
        {note && <p role="status" className="text-sm text-[var(--fg-muted)]">{note}</p>}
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
            {!identical && (
              <div className="max-h-[460px] overflow-auto rounded-md border border-[var(--hairline)]">
                {result.lines.map((line, i) => (
                  <div
                    key={`${line.originalLine ?? ""}-${line.changedLine ?? ""}-${i}`}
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
                        line.type === "added"
                          ? "w-4 shrink-0 text-center text-[var(--cyan)]"
                          : line.type === "removed"
                            ? "w-4 shrink-0 text-center text-[var(--rose)]"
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
