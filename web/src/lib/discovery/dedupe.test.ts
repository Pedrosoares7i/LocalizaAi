import { describe, it, expect } from "vitest";
import { dedupePlaces } from "@/lib/discovery/dedupe";
import type { NormalizedPlace } from "@/lib/discovery/types";

function p(overrides: Partial<NormalizedPlace>): NormalizedPlace {
  return {
    id: "osm-node-1",
    source: "osm",
    sourceId: "node/1",
    name: "Padaria Central",
    nameMissing: false,
    categories: ["Padaria"],
    rating: 0,
    reviewsCount: 0,
    priceLevel: 1,
    description: "",
    address: "Rua A, 10",
    neighborhood: "Centro",
    city: "Jaú",
    lat: -22.2965,
    lng: -48.5582,
    distanceKm: 0.2,
    isOpen: false,
    phone: "",
    website: "",
    openingHours: "",
    image: "",
    tags: [],
    delivery: false,
    takeout: false,
    rawTags: { name: "Padaria Central" },
    completenessScore: 0.5,
    ...overrides,
  } as NormalizedPlace;
}

describe("dedupePlaces (conservative)", () => {
  it("merges exact same OSM identity", () => {
    const a = p({ sourceId: "node/1", id: "osm-node-1" });
    const b = p({ sourceId: "node/1", id: "osm-node-1", phone: "+55 14 0000-0000" });
    const r = dedupePlaces([a, b]);
    expect(r.places).toHaveLength(1);
    expect(r.places[0].phone).toBe("+55 14 0000-0000");
  });

  it("merges same normalized name + same category + very close distance", () => {
    const a = p({ sourceId: "node/1", id: "osm-node-1", lat: -22.2965, lng: -48.5582 });
    const b = p({ sourceId: "way/2", id: "osm-way-2", lat: -22.29652, lng: -48.55822, website: "https://example.com" });
    const r = dedupePlaces([a, b]);
    expect(r.places).toHaveLength(1);
    expect(r.places[0].website).toBe("https://example.com");
  });

  it("does NOT merge unnamed places just because they are close", () => {
    const a = p({ name: "Nome não informado", nameMissing: true, sourceId: "node/1", id: "osm-node-1" });
    const b = p({ name: "Nome não informado", nameMissing: true, sourceId: "node/2", id: "osm-node-2", lat: -22.29651, lng: -48.55821 });
    const r = dedupePlaces([a, b]);
    expect(r.places).toHaveLength(2);
  });

  it("does NOT merge same name but different category", () => {
    const a = p({ sourceId: "node/1", id: "osm-node-1", categories: ["Padaria"] });
    const b = p({ sourceId: "node/2", id: "osm-node-2", categories: ["Farmácia"], lat: -22.29651, lng: -48.55821 });
    const r = dedupePlaces([a, b]);
    expect(r.places).toHaveLength(2);
  });

  it("does NOT merge same name/category when far apart", () => {
    const a = p({ sourceId: "node/1", id: "osm-node-1", lat: -22.2965, lng: -48.5582 });
    const b = p({ sourceId: "node/2", id: "osm-node-2", lat: -22.3065, lng: -48.5682 });
    const r = dedupePlaces([a, b]);
    expect(r.places).toHaveLength(2);
  });
});
