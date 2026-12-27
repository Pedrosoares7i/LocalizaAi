import { normalizeNameKey } from "./data-quality";
import type { NormalizedPlace } from "./types";

function distanceScore(distanceKm: number): number {
  // 0km => 1, 10km => ~0
  return Math.max(0, 1 - distanceKm / 10);
}

function queryMatchScore(place: NormalizedPlace, q: string): number {
  if (!q) return 0.5; // neutral when no query
  const nq = normalizeNameKey(q);
  if (!nq) return 0.5;
  const name = normalizeNameKey(place.name);
  const hay = normalizeNameKey([place.name, place.description, place.address, ...(place.tags || [])].join(" "));
  if (name === nq) return 1;
  if (name.includes(nq)) return 0.9;
  if (name.startsWith(nq) || nq.startsWith(name)) return 0.8;
  if (hay.includes(nq)) return 0.6;
  // token overlap
  const qTokens = nq.split(" ").filter(Boolean);
  if (qTokens.length > 0 && qTokens.every((t) => hay.includes(t))) return 0.7;
  return 0.1;
}

function categoryMatchScore(place: NormalizedPlace, category: string): number {
  if (!category || category === "all_food") return 0.7;
  // place.categories are labels; we can't perfectly map key->label here without import cycles,
  // so treat as mild positive signal (query was already category-filtered at provider).
  return place.categories.length > 0 ? 0.8 : 0.2;
}

/**
 * Relevance = distance (primary) + query match + category match + completeness (light tiebreaker).
 * Completeness is NOT treated as commercial quality/reliability.
 */
export function scorePlace(place: NormalizedPlace, params: { q?: string; category: string }): number {
  const d = distanceScore(place.distanceKm);
  const qm = queryMatchScore(place, params.q || "");
  const cm = categoryMatchScore(place, params.category);
  const comp = place.completenessScore; // 0..1
  return d * 0.6 + qm * 0.2 + cm * 0.1 + comp * 0.1;
}

export function rankPlaces(places: NormalizedPlace[], params: { q?: string; category: string }): NormalizedPlace[] {
  return places
    .map((p) => ({ ...p, relevanceScore: scorePlace(p, params) }))
    .sort((a, b) => {
      const s = (b.relevanceScore ?? 0) - (a.relevanceScore ?? 0);
      if (s !== 0) return s;
      if (a.distanceKm !== b.distanceKm) return a.distanceKm - b.distanceKm;
      return a.name.localeCompare(b.name);
    });
}
