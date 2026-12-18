const UUID_BYTES = 16;
const MAX_TIMESTAMP = 0xffffffffffff;
const UUID_PATTERN =
  /^(?:[0-9a-f]{32}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;
const URN_PREFIX = /^urn:uuid:/i;

export interface UuidFormatOptions {
  uppercase?: boolean;
  hyphens?: boolean;
}

export type UuidVariant = "ncs" | "rfc" | "microsoft" | "future";

export interface UuidGregorianFields {
  timestamp100ns: string;
  unixMilliseconds: number;
  utc: string;
  clockSequence: number;
  node: string;
}

export type UuidInspection =
  | {
      ok: true;
      version: number;
      variant: UuidVariant;
      timestampMs?: number;
      v1?: UuidGregorianFields;
      v6?: UuidGregorianFields;
      special?: "nil" | "max";
    }
  | { ok: false };

const GREGORIAN_EPOCH_TICKS = BigInt("122192928000000000");
const TICKS_PER_MS = BigInt(10000);

/** Decode a 60-bit Gregorian timestamp, 14-bit clock sequence, and 48-bit node for RFC v1/v6 UUIDs. */
function decodeGregorianFields(
  timestampHex: string,
  bytes: Uint8Array,
  normalized: string,
): UuidGregorianFields {
  const timestamp = BigInt(`0x${timestampHex}`);
  const unixTicks = timestamp - GREGORIAN_EPOCH_TICKS;
  // Floor negative times too, so the displayed millisecond contains the instant.
  const milliseconds =
    unixTicks / TICKS_PER_MS -
    (unixTicks < BigInt(0) && unixTicks % TICKS_PER_MS !== BigInt(0) ? BigInt(1) : BigInt(0));
  const unixMilliseconds = Number(milliseconds);
  return {
    timestamp100ns: timestamp.toString(),
    unixMilliseconds,
    utc: new Date(unixMilliseconds).toISOString(),
    clockSequence: ((bytes[8] & 0x3f) << 8) | bytes[9],
    node: normalized.slice(20).toLowerCase(),
  };
}

function validateRandom(random: Uint8Array): void {
  if (random.length !== UUID_BYTES) {
    throw new RangeError("UUID generation requires exactly 16 random bytes");
  }
}

export function uuidV4(random: Uint8Array): Uint8Array {
  validateRandom(random);
  const bytes = random.slice();
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  return bytes;
}

export function uuidV7(nowMs: number, random: Uint8Array): Uint8Array {
  validateRandom(random);
  if (!Number.isSafeInteger(nowMs) || nowMs < 0 || nowMs > MAX_TIMESTAMP) {
    throw new RangeError("UUID v7 timestamp must be an integer from 0 to 2^48 - 1");
  }

  const bytes = random.slice();
  let timestamp = nowMs;
  for (let i = 5; i >= 0; i -= 1) {
    bytes[i] = timestamp % 256;
    timestamp = Math.floor(timestamp / 256);
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x70;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  return bytes;
}

export function formatUuid(
  bytes: Uint8Array,
  { uppercase = false, hyphens = true }: UuidFormatOptions = {},
): string {
  if (bytes.length !== UUID_BYTES) {
    throw new RangeError("UUID formatting requires exactly 16 bytes");
  }

  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  const formatted = hyphens
    ? `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
    : hex;
  return uppercase ? formatted.toUpperCase() : formatted;
}

function unwrapUuid(text: string): string {
  const trimmed = text.trim().replace(/^(["'])([\s\S]*)\1$/, "$2").trim();
  if (URN_PREFIX.test(trimmed)) return trimmed.replace(URN_PREFIX, "");
  return trimmed.startsWith("{") && trimmed.endsWith("}") ? trimmed.slice(1, -1) : trimmed;
}

export function inspectUuid(text: string): UuidInspection {
  const uuid = unwrapUuid(text);
  const normalized = uuid.replace(/-/g, "");
  if (!UUID_PATTERN.test(uuid)) return { ok: false };

  const bytes = new Uint8Array(UUID_BYTES);
  for (let i = 0; i < UUID_BYTES; i += 1) {
    bytes[i] = Number.parseInt(normalized.slice(i * 2, i * 2 + 2), 16);
  }

  const isNil = normalized === "0".repeat(32);
  const isMax = normalized.toLowerCase() === "f".repeat(32);
  const version = bytes[6] >> 4;
  const variantBits = bytes[8];
  const variant: UuidVariant =
    (variantBits & 0x80) === 0
      ? "ncs"
      : (variantBits & 0xc0) === 0x80
        ? "rfc"
        : (variantBits & 0xe0) === 0xc0
          ? "microsoft"
          : "future";

  const result: UuidInspection = {
    ok: true,
    version,
    variant,
    ...(isNil ? { special: "nil" as const } : {}),
    ...(isMax ? { special: "max" as const } : {}),
  };
  if (version === 1 && variant === "rfc") {
    const timestampHex = `${normalized.slice(13, 16)}${normalized.slice(8, 12)}${normalized.slice(0, 8)}`;
    return { ...result, v1: decodeGregorianFields(timestampHex, bytes, normalized) };
  }
  if (version === 6 && variant === "rfc") {
    const timestampHex = `${normalized.slice(0, 8)}${normalized.slice(8, 12)}${normalized.slice(13, 16)}`;
    return { ...result, v6: decodeGregorianFields(timestampHex, bytes, normalized) };
  }
  if (version === 7) {
    let timestampMs = 0;
    for (let i = 0; i < 6; i += 1) {
      timestampMs = timestampMs * 256 + bytes[i];
    }
    return { ...result, timestampMs };
  }
  return result;
}
