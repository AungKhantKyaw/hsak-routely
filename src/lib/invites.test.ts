import { describe, expect, it } from "vitest";
import {
  generateInviteToken,
  hashInviteToken,
  isInviteExpired,
  isValidInviteToken,
} from "@/lib/invites";

describe("generateInviteToken", () => {
  it("produces 64-char hex tokens that differ", () => {
    const a = generateInviteToken();
    const b = generateInviteToken();
    expect(isValidInviteToken(a)).toBe(true);
    expect(isValidInviteToken(b)).toBe(true);
    expect(a).not.toBe(b);
  });
});

describe("hashInviteToken", () => {
  it("is deterministic, hex, and never equal to the raw token", () => {
    const token = generateInviteToken();
    const hash = hashInviteToken(token);
    expect(hash).toBe(hashInviteToken(token));
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(hash).not.toBe(token);
  });
});

describe("isValidInviteToken", () => {
  it("rejects malformed tokens", () => {
    expect(isValidInviteToken("")).toBe(false);
    expect(isValidInviteToken("not-a-token")).toBe(false);
    expect(isValidInviteToken("zz".repeat(32))).toBe(false);
  });
});

describe("isInviteExpired", () => {
  it("compares against now", () => {
    const now = new Date("2026-05-01T12:00:00Z");
    expect(isInviteExpired(new Date("2026-05-01T11:59:59Z"), now)).toBe(true);
    expect(isInviteExpired(new Date("2026-05-01T12:00:01Z"), now)).toBe(false);
    expect(isInviteExpired(new Date("2026-05-01T12:00:00Z"), now)).toBe(true);
  });
});
