import { CATEGORY_DEFS, getCategoryDef, matchesOsmFilter } from "./category-mapper";
import type { OsmElement, PlaceProvider, ProviderResult, SearchParams } from "./types";

const OVERPASS_ENDPOINT = "https://overpass-api.de/api/interpreter";

function buildOverpassQuery(lat: number, lng: number, radiusM: number, categoryKey: string): string {
  const def = getCategoryDef(categoryKey);
  const filters = def.key === "all_food"
    ? CATEGORY_DEFS.filter((c) => c.group === "food" && c.key !== "all_food").flatMap((c) => c.osm)
    : def.osm;

  const seen = new Set<string>();
  const uniq = filters.filter((f) => {
    const k = `${f.key}=${f.value}|${f.extra?.key || ""}~${f.extra?.regex || ""}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });

  const parts = uniq.map((f) => {
    const base = `"${f.key}"="${f.value}"`;
    const extra = f.extra ? `["${f.extra.key}"~"${f.extra.regex}",i]` : "";
    return `nwr[${base}]${extra}(around:${radiusM},${lat},${lng});`;
  });

  // No fixed small cap in query; we request full matching set for the radius and limit in code.
  // "out center tags" returns center for ways/relations.
  return `[out:json][timeout:25];(${parts.join("")});out center tags;`;
}

async function runOverpass(query: string, signal: AbortSignal): Promise<OsmElement[]> {
  const r = await fetch(OVERPASS_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
      "User-Agent": "LocalizaAi/1.0 (local development; place discovery app)",
      Accept: "application/json",
    },
    body: `data=${encodeURIComponent(query)}`,
    signal,
    cache: "no-store",
  });

  if (!r.ok) {
    const text = await r.text().catch(() => "");
    if (r.status === 429 || r.status === 504 || r.status === 502 || r.status === 503) {
      const err = new Error("OVERPASS_BUSY");
      (err as Error & { status?: number; detail?: string }).status = r.status;
      (err as Error & { status?: number; detail?: string }).detail = text.slice(0, 120);
      throw err;
    }
    throw new Error(`Overpass error ${r.status}: ${text.slice(0, 120)}`);
  }

  const data = (await r.json()) as { elements?: OsmElement[]; remark?: string };
  // Overpass can return partial-ish responses with remark; surface as partial.
  const elements = data.elements || [];
  if (data.remark && /timeout|runtime/i.test(data.remark)) {
    const err = new Error("OVERPASS_PARTIAL");
    (err as Error & { elements?: OsmElement[]; remark?: string }).elements = elements;
    (err as Error & { elements?: OsmElement[]; remark?: string }).remark = data.remark;
    throw err;
  }
  return elements;
}

function elementToProviderPlace(el: OsmElement): ProviderResult["places"][number] | null {
  const lat = el.lat ?? el.center?.lat;
  const lng = el.lon ?? el.center?.lon;
  if (lat == null || lng == null) return null;
  const tags = el.tags || {};
  const name = (tags.name || tags["name:pt"] || tags["name:en"] || tags.brand || "").trim() || null;
  return {
    source: "osm",
    sourceId: `${el.type}/${el.id}`,
    osmType: el.type,
    osmId: el.id,
    name,
    lat,
    lng,
    tags,
    raw: { type: el.type, id: el.id, lat, lon: lng, tags },
  };
}

export class OsmProvider implements PlaceProvider {
  readonly name = "osm" as const;

  async search(params: SearchParams): Promise<ProviderResult> {
    const radiusM = Math.round(Math.min(10, Math.max(0.3, params.radiusKm)) * 1000);
    const query = buildOverpassQuery(params.lat, params.lng, radiusM, params.category);

    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 20000);

    let elements: OsmElement[] = [];
    let partial = false;
    let partialReason: string | undefined;

    try {
      elements = await runOverpass(query, controller.signal);
    } catch (err: unknown) {
      const e = err as Error & { elements?: OsmElement[]; remark?: string };
      if (e.message === "OVERPASS_PARTIAL" && e.elements) {
        elements = e.elements;
        partial = true;
        partialReason = "O serviço de mapas retornou resultados parciais (tempo limite interno). Tente um raio menor para maior cobertura.";
      } else if (e.message === "OVERPASS_BUSY") {
        throw new Error("O serviço de mapas (Overpass) está ocupado agora. Tente novamente em instantes ou reduza o raio.");
      } else if (e.name === "AbortError") {
        throw new Error("A busca no OpenStreetMap demorou demais. Tente um raio menor.");
      } else {
        throw err;
      }
    } finally {
      clearTimeout(t);
    }

    // Defensive: keep only elements that actually match requested category
    // (important because query unions can be broad for all_food and we want correctness)
    const def = getCategoryDef(params.category);
    const places = elements
      .map(elementToProviderPlace)
      .filter((p): p is NonNullable<typeof p> => !!p)
      .filter((p) => {
        if (def.key === "all_food") {
          return CATEGORY_DEFS.filter((c) => c.group === "food" && c.key !== "all_food").some((c) => c.osm.some((f) => matchesOsmFilter(p.tags, f)));
        }
        return def.osm.some((f) => matchesOsmFilter(p.tags, f));
      });

    // Coverage signal: very large result sets may indicate dense area; not "incomplete" but warn in meta.
    if (!partial && elements.length >= 1000) {
      partial = true;
      partialReason = "Área com muitos resultados. Alguns estabelecimentos podem não aparecer; reduza o raio ou refine a categoria/busca.";
    }

    return {
      provider: "osm",
      places,
      partial,
      partialReason,
      meta: { fetched: elements.length, matched: places.length, radiusM },
    };
  }
}
