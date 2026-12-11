import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ToastProvider } from "@/components/shared/Toast";
import { NumberBaseConverterClient } from "./NumberBaseConverterClient";

function renderClient() {
  return render(
    <ToastProvider>
      <NumberBaseConverterClient />
    </ToastProvider>,
  );
}

function typeNumber(value: string) {
  fireEvent.change(screen.getByLabelText("Number"), { target: { value } });
}

function selectWidth(bits: number) {
  fireEvent.change(screen.getByLabelText("Two's complement width"), { target: { value: String(bits) } });
}

function cardValue(label: string) {
  const card = screen.getByText(label).closest(".card");
  if (!card) throw new Error(`No card found for ${label}`);
  return card.querySelector("pre")?.textContent ?? "";
}

function signedValue(bits: number) {
  return cardValue(`As a signed ${bits}-bit value`);
}

describe("NumberBaseConverterClient", () => {
  afterEach(cleanup);

  it("reads a 32-bit pattern as a signed value and keeps the fit error", () => {
    renderClient();
    typeNumber("0xFFFFFFFF");
    selectWidth(32);

    expect(signedValue(32)).toBe("-1");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "4294967295 doesn't fit in a signed 32-bit integer (-2147483648 to 2147483647)",
    );
    expect(cardValue("Decimal (base 10)")).toBe("4294967295");
  });

  it("reads 8-bit patterns in both directions", () => {
    renderClient();
    typeNumber("0x80");
    selectWidth(8);

    expect(signedValue(8)).toBe("-128");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "128 doesn't fit in a signed 8-bit integer (-128 to 127)",
    );

    typeNumber("0x7F");
    expect(signedValue(8)).toBe("127");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(cardValue("Two's complement, 8-bit binary")).toBe("01111111");
    expect(cardValue("Two's complement, 8-bit hex")).toBe("7f");
  });

  it("reads a Windows HRESULT as a signed 32-bit value", () => {
    renderClient();
    typeNumber("0x80070005");
    selectWidth(32);

    expect(signedValue(32)).toBe("-2147024891");
    expect(screen.getByRole("alert")).toHaveTextContent(/doesn't fit in a signed 32-bit integer/);
  });

  it("shows a placeholder when the value is wider than the chosen width", () => {
    renderClient();
    typeNumber("0x1FF");
    selectWidth(8);

    const value = signedValue(8);
    expect(value).toMatch(/needs more than 8 bits/);
    expect(value).not.toMatch(/^-?\d+$/);
    expect(screen.getByRole("alert")).toHaveTextContent(/doesn't fit in a signed 8-bit integer/);
  });

  it("shows a placeholder for negative input", () => {
    renderClient();
    typeNumber("-5");

    const value = signedValue(32);
    expect(value).toMatch(/-5 is already signed\. Enter 0 to 4294967295 to read a bit pattern as signed\./);
    expect(value).not.toMatch(/^-?\d+$/);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
