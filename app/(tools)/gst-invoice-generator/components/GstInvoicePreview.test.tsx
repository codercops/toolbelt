import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DEFAULT_GST_SENDER, emptyGstInvoice } from "@/lib/gst-invoice-types";
import { GstInvoicePreview } from "./GstInvoicePreview";

function bigInvoice() {
  const invoice = emptyGstInvoice(DEFAULT_GST_SENDER, "INV/26-27/0001");
  invoice.items[0].rate = 100000;
  return invoice;
}

describe("GstInvoicePreview on a narrow screen", () => {
  afterEach(cleanup);

  it("lets the line items table scroll sideways instead of being cut off by the card", () => {
    render(<GstInvoicePreview invoice={bigInvoice()} />);
    const scroller = screen.getByRole("table").parentElement!;
    expect(scroller.className).toContain("overflow-x-auto");
  });

  it("stacks the amount in words above the totals below sm and keeps them side by side from sm", () => {
    render(<GstInvoicePreview invoice={bigInvoice()} />);
    const wordsColumn = screen.getByText("Amount in words").parentElement!.parentElement!;
    const row = wordsColumn.parentElement!;
    expect(row.className).toContain("flex-col");
    expect(row.className).toContain("sm:flex-row");
    expect(row.firstElementChild).toBe(wordsColumn);

    const totals = screen.getByText("TAXABLE VALUE").closest("div")!.parentElement!;
    expect(totals.className).toContain("w-full");
    expect(totals.className).toContain("sm:max-w-[280px]");
    expect(totals.className).not.toMatch(/(^|\s)max-w-\[280px\]/);
  });
});
