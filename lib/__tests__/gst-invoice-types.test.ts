import { describe, it, expect } from "vitest";
import {
  cloneGstInvoice,
  computeGstTotals,
  DEFAULT_GST_SENDER,
  emptyGstInvoice,
  exampleGstInvoice,
  exportDeclaration,
  financialYear,
  formatMoney,
  formatRate,
  gstDetailLines,
  gstInvoiceFileName,
  nextGstInvoiceNumber,
  placeholderGstInvoice,
  type GstInvoice,
  type GstLineItem,
} from "../gst-invoice-types";
import { isValidGstInvoiceNumber } from "../gst";

// Made-up GSTINs with correct check digits (not real registrations).
const UP_GSTIN = "09ABCDE1234F1ZY";
const KA_GSTIN = "29ABCDE1234F1ZW";
const CHANDIGARH_GSTIN = "04ABCDE1234F1Z8";

function items(...pairs: [number, number][]): GstLineItem[] {
  return pairs.map(([rate, qty], i) => ({ id: `i${i}`, description: "", hsn: "998314", rate, qty }));
}

function totals(
  placeOfSupply: string,
  opts: { gstin?: string; amount?: number; exportUnderLut?: boolean; reverseCharge?: boolean; rate?: number } = {}
) {
  return computeGstTotals({
    items: items([opts.amount ?? 100000, 1]),
    gstRate: opts.rate ?? 18,
    currency: "INR",
    placeOfSupply,
    exportUnderLut: opts.exportUnderLut ?? false,
    reverseCharge: opts.reverseCharge ?? false,
    sender: { gstin: opts.gstin ?? UP_GSTIN },
  });
}

describe("formatRate", () => {
  it("keeps extra decimals for small per-unit rates with Indian grouping for INR", () => {
    expect(formatRate(0.125, "INR")).toBe("₹0.125");
    expect(formatRate(0.0075, "INR")).toBe("₹0.0075");
  });

  it("keeps normal INR and JPY rates looking the same", () => {
    expect(formatRate(250000, "INR")).toBe("₹2,50,000.00");
    expect(formatRate(1234.5, "JPY")).toBe("¥1,234.5");
    expect(formatRate(1235, "JPY")).toBe("¥1,235");
  });

  it("keeps extra decimals in the fallback for an unknown currency code", () => {
    expect(formatRate(0.0075, "NOPE")).toBe("NOPE 0.0075");
    expect(formatRate(19.99, "NOPE")).toBe("NOPE 19.99");
  });

  it("keeps amount calculation using the full rate", () => {
    const t = computeGstTotals({
      items: items([0.125, 10000]),
      gstRate: 0,
      currency: "INR",
      placeOfSupply: "09",
      exportUnderLut: false,
      reverseCharge: false,
      sender: { gstin: "09ABCDE1234F1ZY" },
    });
    expect(t.taxableValue).toBe(1250);
    expect(formatMoney(t.taxableValue, "INR")).toBe("₹1,250.00");
  });
});

describe("computeGstTotals", () => {
  it("splits into CGST and SGST inside one state", () => {
    const t = totals("09");
    expect(t.taxLines).toEqual([
      { label: "CGST", rate: 9, amount: 9000 },
      { label: "SGST", rate: 9, amount: 9000 },
    ]);
    expect(t.taxableValue).toBe(100000);
    expect(t.tax).toBe(18000);
    expect(t.total).toBe(118000);
  });

  it("charges IGST to another state", () => {
    const t = totals("29");
    expect(t.taxLines).toEqual([{ label: "IGST", rate: 18, amount: 18000 }]);
    expect(t.total).toBe(118000);
  });

  it("uses UTGST inside a union territory without a legislature", () => {
    const t = totals("04", { gstin: CHANDIGARH_GSTIN });
    expect(t.taxLines.map((l) => l.label)).toEqual(["CGST", "UTGST"]);
  });

  it("charges nothing on an export under LUT, and IGST on one without", () => {
    const lut = totals("96", { exportUnderLut: true });
    expect(lut.taxLines).toEqual([{ label: "IGST", rate: 0, amount: 0 }]);
    expect(lut.total).toBe(100000);
    const paid = totals("96");
    expect(paid.taxLines).toEqual([{ label: "IGST", rate: 18, amount: 18000 }]);
    expect(paid.total).toBe(118000);
  });

  it("shows one GST row until the supplier's GSTIN or the place of supply is known", () => {
    expect(totals("09", { gstin: "" }).taxLines).toEqual([{ label: "GST", rate: 18, amount: 18000 }]);
    expect(totals("").taxLines).toEqual([{ label: "GST", rate: 18, amount: 18000 }]);
  });

  it("leaves reverse-charge tax out of the total", () => {
    const t = totals("29", { reverseCharge: true });
    expect(t.tax).toBe(18000);
    expect(t.total).toBe(100000);
    expect(t.reverseCharge).toBe(true);
  });

  it("rounds each half of the split so the rows add up to the total", () => {
    const t = totals("09", { amount: 100.03 });
    expect(t.taxLines.map((l) => l.amount)).toEqual([9, 9]);
    expect(t.tax).toBe(18);
    expect(t.total).toBe(118.03);
  });

  it("handles odd rates like 5%", () => {
    const t = totals("09", { rate: 5, amount: 1000 });
    expect(t.taxLines).toEqual([
      { label: "CGST", rate: 2.5, amount: 25 },
      { label: "SGST", rate: 2.5, amount: 25 },
    ]);
  });

  it("rounds each line so the rows sum to the taxable value", () => {
    const t = computeGstTotals({
      items: items([0.1, 1], [0.2, 1]),
      gstRate: 0,
      currency: "INR",
      placeOfSupply: "09",
      exportUnderLut: false,
      reverseCharge: false,
      sender: { gstin: UP_GSTIN },
    });
    expect(t.taxableValue).toBe(0.3);
    expect(t.total).toBe(0.3);
  });
});

describe("new invoices", () => {
  it("starts in rupees at 18%, with the supplier's state as the place of supply", () => {
    const inv = emptyGstInvoice({ ...DEFAULT_GST_SENDER, gstin: UP_GSTIN }, "INV/26-27/0001");
    expect(inv.currency).toBe("INR");
    expect(inv.gstRate).toBe(18);
    expect(inv.placeOfSupply).toBe("09");
    expect(inv.sender.gstin).toBe(UP_GSTIN);
    expect(inv.exportUnderLut).toBe(false);
    expect(inv.reverseCharge).toBe(false);
  });

  it("leaves the place of supply empty without a GSTIN", () => {
    expect(emptyGstInvoice(DEFAULT_GST_SENDER, "INV0001").placeOfSupply).toBe("");
  });

  it("has a placeholder with the same shape, the same on every call", () => {
    const strip = (inv: GstInvoice): GstInvoice => ({
      ...inv,
      id: "",
      number: "",
      dateISO: "",
      createdAt: 0,
      updatedAt: 0,
      items: inv.items.map((item) => ({ ...item, id: "" })),
    });
    expect(placeholderGstInvoice()).toEqual(placeholderGstInvoice());
    expect(strip(placeholderGstInvoice())).toEqual(strip(emptyGstInvoice(DEFAULT_GST_SENDER, "x")));
    expect(placeholderGstInvoice().sender).not.toBe(DEFAULT_GST_SENDER);
  });

  it("has a made-up example that splits as IGST and passes the number rule", () => {
    const inv = exampleGstInvoice("INV/26-27/0001");
    expect(inv.sender.gstin).toBe(UP_GSTIN);
    expect(inv.client.gstin).toBe(KA_GSTIN);
    expect(computeGstTotals(inv).taxLines.map((l) => l.label)).toEqual(["IGST"]);
    expect(isValidGstInvoiceNumber(inv.number)).toBe(true);
  });

  it("copies everything when cloning, so edits don't leak into the saved copy", () => {
    const inv = exampleGstInvoice("INV/26-27/0001");
    const copy = cloneGstInvoice(inv);
    copy.client.addressLines.push("extra");
    copy.items[0].hsn = "000000";
    copy.sender.gstin = "";
    expect(inv.client.addressLines).not.toContain("extra");
    expect(inv.items[0].hsn).toBe("998314");
    expect(inv.sender.gstin).toBe(UP_GSTIN);
  });
});

describe("numbering", () => {
  it.each([
    ["2026-04-01", "26-27"],
    ["2027-03-31", "26-27"],
    ["2026-11-26", "26-27"],
    ["2026-03-31", "25-26"],
    ["2099-12-01", "99-00"],
    ["", ""],
  ])("puts %s in financial year %s", (iso, fy) => {
    expect(financialYear(iso)).toBe(fy);
  });

  it("starts a series for the financial year, within 16 characters", () => {
    const first = nextGstInvoiceNumber([], "2026-11-26");
    expect(first).toBe("INV/26-27/0001");
    expect(isValidGstInvoiceNumber(first)).toBe(true);
  });

  it("counts on from the highest saved number, keeping its prefix", () => {
    expect(nextGstInvoiceNumber([{ number: "CC/26-27/007" }, { number: "CC/26-27/012" }], "2026-11-26")).toBe(
      "CC/26-27/013"
    );
  });

  it("does not carry last year's count into the new financial year", () => {
    expect(
      nextGstInvoiceNumber([{ number: "INV/25-26/0123" }, { number: "INV/26-27/0001" }], "2026-12-09")
    ).toBe("INV/26-27/0002");
  });

  it("starts the new year at 0001 when only last year's numbers are saved", () => {
    expect(nextGstInvoiceNumber([{ number: "INV/25-26/0123" }], "2026-12-09")).toBe("INV/26-27/0001");
  });

  it("carries a custom prefix into the new year, restarting at 1 in the same padding", () => {
    const next = nextGstInvoiceNumber([{ number: "CC/25-26/012" }], "2026-04-05");
    expect(next).toBe("CC/26-27/001");
    expect(isValidGstInvoiceNumber(next)).toBe(true);
  });

  it("takes the series from the most recent year when several are saved", () => {
    expect(
      nextGstInvoiceNumber([{ number: "INV/24-25/0008" }, { number: "CC/25-26/012" }], "2026-04-05")
    ).toBe("CC/26-27/001");
  });

  it("counts on numbers that carry no year, as before", () => {
    expect(nextGstInvoiceNumber([{ number: "GST-0041" }], "2026-12-09")).toBe("GST-0042");
  });

  it("starts the year from a saved series rather than from an undated number", () => {
    expect(nextGstInvoiceNumber([{ number: "GST-0041" }, { number: "INV/25-26/0123" }], "2026-12-09")).toBe(
      "INV/26-27/0001"
    );
  });

  it("keeps the current year's count on the last day of the year and resets the day after", () => {
    expect(nextGstInvoiceNumber([{ number: "INV/26-27/0009" }], "2027-03-31")).toBe("INV/26-27/0010");
    expect(nextGstInvoiceNumber([{ number: "INV/26-27/0009" }], "2027-04-01")).toBe("INV/27-28/0001");
  });

  it("names the PDF after the number", () => {
    expect(gstInvoiceFileName({ number: "INV/26-27/0001" })).toBe("tax-invoice-INV-26-27-0001.pdf");
  });
});

describe("printed details", () => {
  it("prints GSTINs, place of supply and reverse charge", () => {
    const inv = exampleGstInvoice("INV/26-27/0001");
    expect(gstDetailLines(inv)).toEqual({
      sender: `GSTIN: ${UP_GSTIN}`,
      client: [`GSTIN: ${KA_GSTIN}`, "Place of supply: Karnataka (29)", "Reverse charge: No"],
    });
  });

  it("leaves out an unregistered client's GSTIN and an unknown place of supply", () => {
    const inv = { ...exampleGstInvoice("x"), placeOfSupply: "", reverseCharge: true };
    inv.client.gstin = "";
    expect(gstDetailLines(inv).client).toEqual(["Reverse charge: Yes"]);
  });

  it("writes the export declaration only on exports", () => {
    expect(exportDeclaration({ placeOfSupply: "09", exportUnderLut: false, lutArn: "" })).toBe("");
    expect(exportDeclaration({ placeOfSupply: "96", exportUnderLut: false, lutArn: "" })).toBe(
      "Supply meant for export on payment of integrated tax."
    );
    expect(exportDeclaration({ placeOfSupply: "96", exportUnderLut: true, lutArn: " AD0904260000000 " })).toBe(
      "Supply meant for export under Letter of Undertaking without payment of integrated tax. LUT ARN: AD0904260000000"
    );
  });

  it("formats rupees with Indian digit grouping and other currencies as usual", () => {
    expect(formatMoney(118000, "INR")).toBe("₹1,18,000.00");
    expect(formatMoney(1800, "USD")).toBe("$1,800.00");
  });
});
