// PS-SMS-01 — phone-number normalisation for Turkish mobile numbers.
//
// Both vendors want a plain MSISDN (no '+'): Netgsm and İleti Merkezi expect 90XXXXXXXXXX or the
// bare 10-digit national number (5XXXXXXXXX). We normalise every stored/entered form to the 12-digit
// 90-prefixed MSISDN so the gate and the adapters agree, and so the SMS suppression match is exact.
// Defaults to Türkiye (+90) because this is a Turkish-market feature; an already-international number
// (leading '+' or '00') is kept as its digits.

/** Normalise to a bare international MSISDN (digits only, no '+'). Returns null if implausible. */
export function normalizePhone(input: string | null | undefined): string | null {
  if (!input) return null;
  let s = String(input).trim();
  const hadPlus = s.startsWith("+") || s.startsWith("00");
  s = s.replace(/[^0-9]/g, "");
  if (s.startsWith("00")) s = s.slice(2);
  if (!s) return null;

  if (hadPlus) {
    // Already international; trust the country code as typed.
    return s.length >= 10 && s.length <= 15 ? s : null;
  }
  // Turkish national forms → 90 + 10-digit number.
  if (s.startsWith("90") && s.length === 12) return s;
  if (s.startsWith("0") && s.length === 11) return "90" + s.slice(1); // 05XXXXXXXXX
  if (s.length === 10 && s.startsWith("5")) return "90" + s; // 5XXXXXXXXX
  // Any other plausible international number, left as-is.
  if (s.length >= 11 && s.length <= 15) return s;
  return null;
}

/** True iff the input normalises to a plausible MSISDN. */
export function isValidPhone(input: string | null | undefined): boolean {
  return normalizePhone(input) !== null;
}
