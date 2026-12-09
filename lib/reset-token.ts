import crypto from "crypto";

// Reset tokens are stored only as a SHA-256 hash, so a database leak doesn't hand out working links.
export const hashResetToken = (token: string) =>
  crypto.createHash("sha256").update(token).digest("hex");
