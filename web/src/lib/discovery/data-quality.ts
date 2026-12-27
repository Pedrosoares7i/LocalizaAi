/** Collapse whitespace, trim, preserve original characters/case except spacing normalization. */
export function normalizeSpaces(value: string | null | undefined): string {
  if (!value) return "";
  return value.replace(/\s+/g, " ").trim();
}

export function normalizeNameKey(value: string | null | undefined): string {
  const s = normalizeSpaces(value).toLowerCase();
  // remove diacritics for comparison only (not for display)
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

export function normalizePhone(value: string | null | undefined): string {
  const s = normalizeSpaces(value);
  if (!s) return "";
  // keep original-looking phone but normalize whitespace; do not invent
  return s.replace(/[\s-]+/g, " ").trim();
}

export function normalizeWebsite(value: string | null | undefined): { display: string; href: string } {
  const s = normalizeSpaces(value);
  if (!s) return { display: "", href: "" };
  // preserve original as display (trimmed). Only add scheme for href when clearly missing.
  const href = /^https?:\/\//i.test(s) ? s : /^www\./i.test(s) ? `https://${s}` : s.includes(".") && !s.includes(" ") ? `https://${s}` : s;
  return { display: s, href };
}

export function buildAddress(tags: Record<string, string>): { address: string; neighborhood: string; city: string } {
  const hn = normalizeSpaces(tags["addr:housenumber"]);
  const street = normalizeSpaces(tags["addr:street"]);
  const neighborhood = normalizeSpaces(tags["addr:neighbourhood"] || tags["addr:suburb"] || tags["addr:quarter"] || tags["addr:district"] || "");
  const city = normalizeSpaces(tags["addr:city"] || tags["addr:town"] || tags["addr:village"] || tags["addr:municipality"] || tags["addr:hamlet"] || "");
  const state = normalizeSpaces(tags["addr:state"] || tags["addr:region"] || "");
  const postcode = normalizeSpaces(tags["addr:postcode"] || "");
  const country = normalizeSpaces(tags["addr:country"] || "");

  const line1 = [street, hn].filter(Boolean).join(", ") || street || "";
  const fullLine = normalizeSpaces(tags["addr:full"]); // sometimes present
  const parts = fullLine ? [fullLine] : [line1, neighborhood, city, state, postcode, country].filter(Boolean);
  const unique: string[] = [];
  for (const p of parts) {
    if (p && !unique.some((u) => u.toLowerCase() === p.toLowerCase())) unique.push(p);
  }
  return {
    address: unique.length ? unique.join(", ") : "",
    neighborhood: neighborhood || city || "",
    city: [city, state, country].filter(Boolean).join(", "),
  };
}

export function completenessScore(fields: { address?: string; phone?: string; website?: string; openingHours?: string; nameMissing?: boolean }): number {
  let score = 0;
  if (!fields.nameMissing) score += 2;
  if (fields.address) score += 2;
  if (fields.phone) score += 1;
  if (fields.website) score += 1;
  if (fields.openingHours) score += 1;
  return score / 7; // 0..1
}
