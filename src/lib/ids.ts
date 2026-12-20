// Cryptographically-strong identifier helpers used for ids, ticket codes and
// unguessable verification tokens. Uses the Web Crypto API (available in all
// modern browsers and in Node's global scope).

const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"; // no I, L, O, U

function randomBytes(len: number): Uint8Array {
  const arr = new Uint8Array(len);
  crypto.getRandomValues(arr);
  return arr;
}

/** RFC-4122-ish v4 UUID (falls back to manual build if randomUUID is absent). */
export function uuid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  const b = randomBytes(16);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const hex = Array.from(b, (x) => x.toString(16).padStart(2, "0"));
  return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex
    .slice(6, 8)
    .join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10, 16).join("")}`;
}

function base32(len: number): string {
  const bytes = randomBytes(len);
  let out = "";
  for (let i = 0; i < len; i++) {
    out += CROCKFORD[bytes[i] % CROCKFORD.length];
  }
  return out;
}

/**
 * Human-readable, scannable ticket code: HZR-XXXX-XXXX (Crockford base32).
 * Designed to be typed in as a manual check-in fallback.
 */
export function ticketCode(): string {
  return `HZR-${base32(4)}-${base32(4)}`;
}

/**
 * Opaque, unpredictable verification token placed inside the QR code. ~160 bits
 * of entropy — not derivable from the ticket code or any participant data.
 */
export function verificationToken(): string {
  const bytes = randomBytes(20);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
