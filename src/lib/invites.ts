import { createHash, randomBytes } from "node:crypto";

/** Invite tokens are 32 random bytes, hex-encoded (64 chars). */
export function generateInviteToken(): string {
  return randomBytes(32).toString("hex");
}

export function isValidInviteToken(token: string): boolean {
  return /^[a-f0-9]{64}$/.test(token);
}

/** Only the hash is stored in the database — a leaked DB does not leak usable links. */
export function hashInviteToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function isInviteExpired(expiresAt: Date, now: Date = new Date()): boolean {
  return expiresAt.getTime() <= now.getTime();
}
