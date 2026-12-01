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

  it("notes when the two inputs use different line endings", () => {
    typeBoth("alpha\r\nbeta\r\n", "alpha\nbeta\n");
    expect(screen.getByText("Texts are identical")).toBeInTheDocument();
    expect(screen.getByText(/Line endings differ: Original uses CRLF, Changed uses LF/)).toBeInTheDocument();
  });

  it("shows the limit message instead of a diff for oversized input", () => {
    typeBoth("x".repeat(DIFF_INPUT_LIMIT + 1), "small\n");
    expect(screen.getByRole("alert")).toHaveTextContent("Original: input exceeds 500,000 characters.");
    expect(screen.queryByText("+1")).not.toBeInTheDocument();
  });
});
