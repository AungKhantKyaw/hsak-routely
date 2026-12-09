import { describe, expect, it } from "vitest";
import { hasRoleEnough } from "@/lib/roles";

describe("hasRoleEnough", () => {
  it("owner can do everything", () => {
    expect(hasRoleEnough("owner", "owner")).toBe(true);
    expect(hasRoleEnough("owner", "editor")).toBe(true);
    expect(hasRoleEnough("owner", "viewer")).toBe(true);
  });

  it("editor cannot act as owner", () => {
    expect(hasRoleEnough("editor", "editor")).toBe(true);
    expect(hasRoleEnough("editor", "viewer")).toBe(true);
    expect(hasRoleEnough("editor", "owner")).toBe(false);
  });

  it("viewer is read-only", () => {
    expect(hasRoleEnough("viewer", "viewer")).toBe(true);
    expect(hasRoleEnough("viewer", "editor")).toBe(false);
    expect(hasRoleEnough("viewer", "owner")).toBe(false);
  });
});
