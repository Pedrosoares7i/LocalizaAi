import { describe, it, expect } from "vitest";
import { normalizeSpaces, normalizeNameKey, normalizePhone, normalizeWebsite, buildAddress, completenessScore } from "@/lib/discovery/data-quality";

describe("data-quality", () => {
  it("normalizes spaces without changing meaning", () => {
    expect(normalizeSpaces("  Padaria   do   Zé  ")).toBe("Padaria do Zé");
  });

  it("normalizes name key for comparison only (diacritics/case)", () => {
    expect(normalizeNameKey("  Café São  Paulo ")).toBe("cafe sao paulo");
  });

  it("normalizes phone spacing but does not invent", () => {
    expect(normalizePhone(" +55  (14)  3622-0000 ")).toBe("+55 (14) 3622 0000");
    expect(normalizePhone("")).toBe("");
  });

  it("normalizes website href but preserves display", () => {
    expect(normalizeWebsite("www.exemplo.com")).toEqual({ display: "www.exemplo.com", href: "https://www.exemplo.com" });
    expect(normalizeWebsite("https://jao.com.br")).toEqual({ display: "https://jao.com.br", href: "https://jao.com.br" });
    expect(normalizeWebsite("")).toEqual({ display: "", href: "" });
  });

  it("builds address from OSM tags without inventing", () => {
    const a = buildAddress({ "addr:street": "Rua Major Prado", "addr:housenumber": "123", "addr:city": "Jaú", "addr:state": "SP" });
    expect(a.address).toContain("Rua Major Prado");
    expect(a.address).toContain("123");
    expect(a.city).toContain("Jaú");
  });

  it("returns empty address when not available", () => {
    expect(buildAddress({}).address).toBe("");
  });

  it("computes completeness as data-availability signal", () => {
    expect(completenessScore({ nameMissing: false, address: "x", phone: "1", website: "w", openingHours: "h" })).toBe(1);
    expect(completenessScore({ nameMissing: true })).toBe(0);
  });
});
