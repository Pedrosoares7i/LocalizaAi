import { describe, it, expect } from "vitest";
import { rankPlaces } from "@/lib/discovery/relevance";
import { matchesCategory, getCategoryDef } from "@/lib/discovery/category-mapper";
import type { NormalizedPlace } from "@/lib/discovery/types";

function p(overrides: Partial<NormalizedPlace>): NormalizedPlace {
  return {
    id: "x",
    source: "osm",
    sourceId: "node/1",
    name: "Lugar",
    nameMissing: false,
    categories: ["Restaurante"],
    rating: 0,
    reviewsCount: 0,
    priceLevel: 1,
    description: "",
    address: "",
    neighborhood: "",
    city: "",
    lat: 0,
    lng: 0,
    distanceKm: 1,
    isOpen: false,
    phone: "",
    website: "",
    openingHours: "",
    image: "",
    tags: [],
    delivery: false,
    takeout: false,
    rawTags: {},
    completenessScore: 0.2,
    ...overrides,
  } as NormalizedPlace;
}

describe("relevance", () => {
  it("ranks closer place higher when query is neutral", () => {
    const far = p({ id: "far", distanceKm: 5, completenessScore: 1 });
    const near = p({ id: "near", distanceKm: 0.2, completenessScore: 0 });
    const ranked = rankPlaces([far, near], { q: "", category: "all_food" });
    expect(ranked[0].id).toBe("near");
  });

  it("boosts name/query match", () => {
    const generic = p({ id: "g", name: "Bar Central", distanceKm: 0.2, tags: [] });
    const match = p({ id: "m", name: "Pizzaria Napoli", distanceKm: 0.5, tags: ["pizza"] });
    const ranked = rankPlaces([generic, match], { q: "pizza", category: "all_food" });
    expect(ranked[0].id).toBe("m");
  });

  it("uses completeness only as light tiebreaker (does not beat much closer)", () => {
    const close = p({ id: "close", distanceKm: 0.1, completenessScore: 0 });
    const farComplete = p({ id: "far", distanceKm: 3, completenessScore: 1, phone: "1", website: "w", openingHours: "h", address: "a" });
    const ranked = rankPlaces([farComplete, close], { q: "", category: "all_food" });
    expect(ranked[0].id).toBe("close");
  });
});

describe("category mapper", () => {
  it("matches pizza by cuisine tag", () => {
    expect(matchesCategory({ amenity: "restaurant", cuisine: "pizza" }, "pizza")).toBe(true);
  });

  it("matches all_food for bakery/confectionery", () => {
    expect(matchesCategory({ shop: "bakery" }, "all_food")).toBe(true);
    expect(matchesCategory({ shop: "confectionery" }, "all_food")).toBe(true);
  });

  it("resolves known category def", () => {
    expect(getCategoryDef("cafe").label).toBe("Cafeterias");
  });
});
