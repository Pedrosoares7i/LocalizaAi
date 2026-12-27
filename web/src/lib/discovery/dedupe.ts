import type { NormalizedPlace } from "./types";
import { normalizeNameKey } from "./data-quality";

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function sameCategory(a: NormalizedPlace, b: NormalizedPlace): boolean {
  const ac = new Set(a.categories.map((c) => c.toLowerCase()));
  return b.categories.some((c) => ac.has(c.toLowerCase()));
}

function isBetter(a: NormalizedPlace, b: NormalizedPlace): boolean {
  // prefer record with real name, then more complete
  if (a.nameMissing !== b.nameMissing) return !a.nameMissing;
  return a.completenessScore > b.completenessScore;
}

function mergePlaces(primary: NormalizedPlace, secondary: NormalizedPlace): NormalizedPlace {
  const better = isBetter(secondary, primary) ? secondary : primary;
  const worse = better === primary ? secondary : primary;
  const merged: NormalizedPlace = { ...better };
  // fill missing fields only (no overwriting real data)
  if (!merged.phone && worse.phone) merged.phone = worse.phone;
  if (!merged.website && worse.website) merged.website = worse.website;
  if (!merged.openingHours && worse.openingHours) merged.openingHours = worse.openingHours;
  if ((!merged.address || merged.address === "Endereço não informado") && worse.address && worse.address !== "Endereço não informado") {
    merged.address = worse.address;
    merged.neighborhood = merged.neighborhood || worse.neighborhood;
    merged.city = merged.city || worse.city;
  }
  if (merged.tags.length === 0 && worse.tags.length > 0) merged.tags = worse.tags;
  // preserve provenance
  const ids = new Set([merged.sourceId, worse.sourceId, ...(merged.osmIdsMerged || [])]);
  merged.osmIdsMerged = Array.from(ids);
  // keep raw tags from better; also preserve secondary raw tags reference
  if (!merged.rawTags || Object.keys(merged.rawTags).length === 0) merged.rawTags = worse.rawTags;
  merged.completenessScore = Math.max(primary.completenessScore, secondary.completenessScore);
  return merged;
}

/**
 * Conservative deduplication.
 * - Exact same provider+source identity => merge.
 * - Otherwise merge ONLY when normalized name is non-empty, names match, category matches, and distance is very small.
 * Never merge unnamed places by proximity alone.
 */
export function dedupePlaces(places: NormalizedPlace[]): { places: NormalizedPlace[]; mergedCount: number } {
  const byId = new Map<string, NormalizedPlace>();
  const result: NormalizedPlace[] = [];
  let mergedCount = 0;

  // First pass: exact identity
  for (const p of places) {
    const key = `${p.source}:${p.sourceId}`;
    const existing = byId.get(key);
    if (existing) {
      byId.set(key, mergePlaces(existing, p));
      mergedCount++;
    } else {
      byId.set(key, p);
    }
  }

  const unique = Array.from(byId.values());

  // Second pass: conservative fuzzy dedupe
  for (const p of unique) {
    const pName = normalizeNameKey(p.nameMissing ? "" : p.name);
    let mergedInto: NormalizedPlace | null = null;

    for (let i = 0; i < result.length; i++) {
      const r = result[i];
      // never merge if either has missing name (too risky)
      if (p.nameMissing || r.nameMissing) continue;
      const rName = normalizeNameKey(r.name);
      if (!pName || !rName || pName !== rName) continue;
      if (!sameCategory(p, r)) continue;
      const distM = haversineMeters(p.lat, p.lng, r.lat, r.lng);
      if (distM > 60) continue;
      // conservative merge: same normalized name + same category + within 60m
      result[i] = mergePlaces(r, p);
      mergedInto = result[i];
      mergedCount++;
      break;
    }

    if (!mergedInto) result.push(p);
  }

  return { places: result, mergedCount };
}
