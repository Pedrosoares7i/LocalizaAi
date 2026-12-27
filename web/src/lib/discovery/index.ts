import { getCategoryDef, osmTagsToLabel } from "./category-mapper";
import { buildAddress, completenessScore, normalizeNameKey, normalizePhone, normalizeSpaces, normalizeWebsite } from "./data-quality";
import { dedupePlaces } from "./dedupe";
import { rankPlaces } from "./relevance";
import { OsmProvider } from "./osm-provider";
import type { DiscoveryResult, NormalizedPlace, PlaceProvider, ProviderName, ProviderPlace, SearchParams } from "./types";

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function normalizeProviderPlace(p: ProviderPlace, origin: { lat: number; lng: number }): NormalizedPlace {
  const tags = p.tags || {};
  const rawName = p.name;
  const name = normalizeSpaces(rawName);
  const nameMissing = !name;
  const displayName = nameMissing ? "Nome não informado" : name;
  const { address, neighborhood, city } = buildAddress(tags);
  const cat = osmTagsToLabel(tags);
  const phone = normalizePhone(tags.phone || tags["contact:phone"] || tags["contact:mobile"] || "");
  const website = normalizeWebsite(tags.website || tags["contact:website"] || tags["brand:website"] || "");
  const openingHours = normalizeSpaces(tags.opening_hours || "");
  const cuisine = (tags.cuisine || "").split(";").map((s) => normalizeSpaces(s)).filter(Boolean).slice(0, 3);
  const distanceKm = haversineKm(origin.lat, origin.lng, p.lat, p.lng);
  const descriptionParts = [cat.label, cuisine.join(", "), neighborhood || city].filter(Boolean);

  return {
    id: `${p.source}-${p.sourceId.replace(/\//g, "-")}`,
    source: p.source,
    sourceId: p.sourceId,
    osmType: p.osmType,
    osmId: p.osmId ? String(p.osmId) : undefined,
    name: displayName,
    nameMissing,
    categories: [cat.label as NormalizedPlace["categories"][number]],
    rating: 0,
    reviewsCount: 0,
    priceLevel: 1,
    description: descriptionParts.join(" · ") || "Local encontrado no OpenStreetMap.",
    address: address || "Endereço não informado",
    neighborhood: neighborhood || city || "Região",
    city,
    lat: p.lat,
    lng: p.lng,
    distanceKm: Math.round(distanceKm * 10) / 10,
    isOpen: false, // never guess
    phone,
    website: website.href || "",
    openingHours,
    image: "",
    tags: [...cuisine, tags.takeaway === "yes" ? "para levar" : "", tags.delivery === "yes" ? "entrega" : ""].filter(Boolean).slice(0, 4),
    delivery: tags.delivery === "yes",
    takeout: tags.takeaway === "yes",
    rawTags: tags,
    completenessScore: completenessScore({ address: address || undefined, phone: phone || undefined, website: website.href || undefined, openingHours: openingHours || undefined, nameMissing }),
  };
}

export class DiscoveryEngine {
  constructor(private providers: PlaceProvider[]) {}

  static default(): DiscoveryEngine {
    // Multi-provider ready. Only OSM enabled by default (no keys / no paid integrations).
    const providers: PlaceProvider[] = [new OsmProvider()];
    return new DiscoveryEngine(providers);
  }

  async search(params: SearchParams): Promise<DiscoveryResult> {
    const q = normalizeSpaces(params.q || "").toLowerCase();
    const def = getCategoryDef(params.category);
    const results = await Promise.all(this.providers.map((p) => p.search({ ...params, q, category: def.key })));

    const partial = results.some((r) => r.partial);
    const partialReasons = results.map((r) => r.partialReason).filter(Boolean) as string[];
    const providerNames = results.map((r) => r.provider) as ProviderName[];

    let places = results.flatMap((r) => r.places).map((p) => normalizeProviderPlace(p, { lat: params.lat, lng: params.lng }));

    // server-side text filter (name/cuisine/tags/address)
    if (q) {
      const nq = normalizeNameKey(q);
      places = places.filter((p) => {
        const hay = normalizeNameKey([p.nameMissing ? "" : p.name, p.description, p.address, p.city, p.neighborhood, ...(p.tags || [])].join(" "));
        return hay.includes(nq) || (p.tags || []).some((t) => normalizeNameKey(t).includes(nq));
      });
    }

    const totalFetched = places.length;
    const deduped = dedupePlaces(places);
    const ranked = rankPlaces(deduped.places, { q, category: def.key });

    // limit for UI (keep reasonable). Do not claim full coverage.
    const limited = ranked.slice(0, 120);

    return {
      places: limited,
      source: providerNames.length === 1 ? providerNames[0] : "mixed",
      partial,
      partialReason: partialReasons[0],
      meta: {
        count: limited.length,
        radiusKm: params.radiusKm,
        category: def.key,
        center: { lat: params.lat, lng: params.lng },
        providers: providerNames,
        totalFetched,
        totalAfterDedupe: deduped.places.length,
      },
      attribution: "© OpenStreetMap contributors",
    };
  }
}
