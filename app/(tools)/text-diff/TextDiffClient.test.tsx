import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TextDiffClient } from "./TextDiffClient";
import { DIFF_INPUT_LIMIT } from "@/lib/text-diff";

vi.mock("@/components/shared/Toast", () => ({ useToast: () => ({ push: vi.fn() }) }));
afterEach(cleanup);

function typeBoth(original: string, changed: string) {
  render(<TextDiffClient />);
  fireEvent.change(screen.getByLabelText("Original"), { target: { value: original } });
  fireEvent.change(screen.getByLabelText("Changed"), { target: { value: changed } });
}

describe("TextDiffClient", () => {
  it("shows the added and removed counts for a changed line", () => {
    typeBoth("alpha\nbeta\ngamma\n", "alpha\nBETA\ngamma\n");
    expect(screen.getByText("+1")).toBeInTheDocument();
    expect(screen.getByText("-1")).toBeInTheDocument();
    expect(screen.getByText("beta")).toBeInTheDocument();
  });

  it("says the texts are identical when nothing changed", () => {
    typeBoth("alpha\nbeta\n", "alpha\nbeta\n");
    expect(screen.getByText("Texts are identical")).toBeInTheDocument();
  });

  it("swaps the two inputs", () => {
    typeBoth("alpha\n", "beta\n");
    fireEvent.click(screen.getByRole("button", { name: "Swap inputs" }));
    expect(screen.getByLabelText("Original")).toHaveValue("beta\n");
    expect(screen.getByLabelText("Changed")).toHaveValue("alpha\n");
  });

  it("treats whitespace-only differences as identical with the toggle on", () => {
    typeBoth("alpha\n  beta  \n", "alpha\nbeta\n");
    expect(screen.getByText("+1")).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Ignore whitespace"));
    expect(screen.getByText("Texts are identical")).toBeInTheDocument();
  });

  it("highlights the matching words when two lines in a row change", async () => {
    typeBoth("name=alice\nport=80\n", "name=bob\nport=8080\n");
    // The diff renders from useDeferredValue, so await the deferred commit.
    await screen.findByText("alice");
    expect(screen.getByText("bob")).toBeInTheDocument();
    expect(screen.getByText("80")).toBeInTheDocument();
    expect(screen.getByText("8080")).toBeInTheDocument();
  });

  it("caps the rendered rows at 500 with a note", async () => {
    const changed = Array.from({ length: 600 }, (_, i) => `line ${i + 1}`).join("\n") + "\n";
    typeBoth("", changed);
    await screen.findByText("Results truncated: only the first 500 lines are displayed.");
    expect(screen.getByText("line 500")).toBeInTheDocument();
    expect(screen.queryByText("line 501")).not.toBeInTheDocument();
  });

  it("shows the missing-newline marker under the row without a trailing newline", async () => {
    typeBoth("a\nb", "a\nb\n");
    await screen.findByText("\\ No newline at end of file");
  });

  it("notes when the diff is approximate", async () => {
    const lines = Array.from({ length: 5000 }, (_, i) => `line ${i + 1}`);
    const changed = [...lines];
    for (let i = 3; i < 5000; i += 4) changed[i] = `line ${i + 1} changed`;
    typeBoth(`${lines.join("\n")}\n`, `${changed.join("\n")}\n`);
    await screen.findByText(/Approximate diff: the changes are too scattered/, undefined, { timeout: 10000 });
  });

  it("shows the limit message instead of a diff for oversized input", () => {
    typeBoth("x".repeat(DIFF_INPUT_LIMIT + 1), "small\n");
    expect(screen.getByRole("alert")).toHaveTextContent("Original: input exceeds 500,000 characters.");
    expect(screen.queryByText("+1")).not.toBeInTheDocument();
  });
});
