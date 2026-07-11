// Some numeric-looking spec fields (batteryCapacity, range, motorPower, ...) are declared as
// String? in the schema (free text like "50 kWh"), but AI autofill or manual entry can hand
// back a bare number. Prisma rejects a number for a String? column with a hard 500, so coerce
// at the API boundary regardless of where the bad value came from.
export function toStringOrNull(v: unknown): string | null {
  if (v === undefined || v === null || v === "") return null;
  return String(v);
}
