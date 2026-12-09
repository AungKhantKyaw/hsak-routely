import { describe, expect, it } from "vitest";
import { sanitizeRichHtml } from "@/lib/sanitize-html";

describe("sanitizeRichHtml", () => {
  it("preserves safe formatting tags and links", () => {
    const input = '<p><strong>Bring</strong> <em>water</em> and <a href="https://doc.govt.nz" onclick="alert(1)">check DOC</a>.</p><ul><li>Hat</li></ul>';
    expect(sanitizeRichHtml(input)).toBe(
      '<p><strong>Bring</strong> <em>water</em> and <a href="https://doc.govt.nz" target="_blank" rel="noopener noreferrer">check DOC</a>.</p><ul><li>Hat</li></ul>',
    );
  });

  it("strips scripts, event handlers, and javascript: URLs", () => {
    const input = '<p onload="x()">Hello</p><script>alert(1)</script><a href="javascript:alert(1)">bad</a>';
    expect(sanitizeRichHtml(input)).toBe("<p>Hello</p><a>bad</a>");
  });

  it("returns empty string for empty editor markup", () => {
    expect(sanitizeRichHtml("<p></p>")).toBe("");
    expect(sanitizeRichHtml("<p><br></p>")).toBe("");
    expect(sanitizeRichHtml("   ")).toBe("");
    expect(sanitizeRichHtml(null)).toBe("");
  });
});
