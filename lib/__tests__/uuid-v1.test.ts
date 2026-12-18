import { describe, expect, it } from "vitest";
import { inspectUuid } from "../uuid";

function decodeV1(value: string) {
  const result = inspectUuid(value);
  if (!result.ok || !result.v1) throw new Error("Expected RFC v1");
  return result.v1;
}

function decodeV6(value: string) {
  const result = inspectUuid(value);
  if (!result.ok || !result.v6) throw new Error("Expected RFC v6");
  return result.v6;
}

describe("UUID v1 decoding", () => {
  // Independent fixture: RFC 9562 Appendix A.1 and Figure 15.
  it("decodes the RFC test vector", () => {
    expect(decodeV1("C232AB00-9414-11EC-B3C8-9F6BDECED846")).toEqual({
      timestamp100ns: "138648505420000000", unixMilliseconds: 1645557742000,
      utc: "2022-02-22T19:22:22.000Z", clockSequence: 13256, node: "9f6bdeced846",
    });
  });
  it("handles zero and maximum 60-bit timestamps and 14-bit clock sequences", () => {
    expect(decodeV1("00000000-0000-1000-8000-000000000000")).toMatchObject({ timestamp100ns: "0", unixMilliseconds: -12219292800000, utc: "1582-10-15T00:00:00.000Z", clockSequence: 0, node: "000000000000" });
    expect(decodeV1("ffffffff-ffff-1fff-bfff-ffffffffffff")).toMatchObject({ timestamp100ns: "1152921504606846975", unixMilliseconds: 103072857660684, clockSequence: 16383, node: "ffffffffffff" });
  });
  it("retains sub-millisecond ticks and floors instants immediately before Unix epoch", () => {
    expect(decodeV1("13813fff-1dd2-11b2-8000-000000000000")).toMatchObject({ timestamp100ns: "122192927999999999", unixMilliseconds: -1, utc: "1969-12-31T23:59:59.999Z" });
    expect(decodeV1("13814001-1dd2-11b2-8000-000000000000")).toMatchObject({ timestamp100ns: "122192928000000001", unixMilliseconds: 0 });
    expect(decodeV1("13814000-1dd2-11b2-8000-000000000000").unixMilliseconds).toBe(0);
  });
  it("accepts compact input", () => {
    expect(decodeV1("C232AB00941411ECB3C89F6BDECED846").clockSequence).toBe(13256);
  });
  it.each(["bad", "00000000-0000-1000-0000-000000000000", "00000000-0000-1000-c000-000000000000", "00000000-0000-1000-e000-000000000000", "00000000-0000-4000-8000-000000000000", "00000000-0000-6000-8000-000000000000", "00000000-0000-7000-8000-000000000000"])("does not decode v1 fields for %s", value => {
    expect(inspectUuid(value)).not.toHaveProperty("v1");
  });
});

describe("UUID v6 decoding", () => {
  // Independent fixture: RFC 9562 Appendix A.5 (same instant, clock sequence, and node as A.1).
  it("decodes the RFC test vector to the same fields as v1", () => {
    const expected = decodeV1("C232AB00-9414-11EC-B3C8-9F6BDECED846");
    expect(decodeV6("1EC9414C-232A-6B00-B3C8-9F6BDECED846")).toEqual(expected);
    expect(expected).toEqual({
      timestamp100ns: "138648505420000000",
      unixMilliseconds: 1645557742000,
      utc: "2022-02-22T19:22:22.000Z",
      clockSequence: 13256,
      node: "9f6bdeced846",
    });
  });

  it("handles zero and maximum 60-bit timestamps and 14-bit clock sequences", () => {
    expect(decodeV6("00000000-0000-6000-8000-000000000000")).toMatchObject({
      timestamp100ns: "0",
      unixMilliseconds: -12219292800000,
      utc: "1582-10-15T00:00:00.000Z",
      clockSequence: 0,
      node: "000000000000",
    });
    expect(decodeV6("ffffffff-ffff-6fff-bfff-ffffffffffff")).toMatchObject({
      timestamp100ns: "1152921504606846975",
      unixMilliseconds: 103072857660684,
      clockSequence: 16383,
      node: "ffffffffffff",
    });
  });

  it("retains sub-millisecond ticks and floors instants immediately before Unix epoch", () => {
    expect(decodeV6("1b21dd21-3813-6fff-8000-000000000000")).toMatchObject({
      timestamp100ns: "122192927999999999",
      unixMilliseconds: -1,
      utc: "1969-12-31T23:59:59.999Z",
    });
    expect(decodeV6("1b21dd21-3814-6001-8000-000000000000")).toMatchObject({
      timestamp100ns: "122192928000000001",
      unixMilliseconds: 0,
    });
    expect(decodeV6("1b21dd21-3814-6000-8000-000000000000").unixMilliseconds).toBe(0);
  });

  it("accepts compact input", () => {
    expect(decodeV6("1EC9414C232A6B00B3C89F6BDECED846").clockSequence).toBe(13256);
  });

  it.each([
    "bad",
    "00000000-0000-6000-0000-000000000000",
    "00000000-0000-6000-c000-000000000000",
    "00000000-0000-6000-e000-000000000000",
    "C232AB00-9414-11EC-B3C8-9F6BDECED846",
    "00000000-0000-4000-8000-000000000000",
    "00000000-0000-7000-8000-000000000000",
  ])("does not decode v6 fields for %s", (value) => {
    expect(inspectUuid(value)).not.toHaveProperty("v6");
  });
});
