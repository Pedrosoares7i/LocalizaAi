import { NextRequest, NextResponse } from "next/server";
import { getCategoryDef } from "@/lib/discovery/category-mapper";
import { DiscoveryEngine } from "@/lib/discovery";

type CacheEntry = { ts: number; data: unknown };
const cache = new Map<string, CacheEntry>();
const TTL_MS = 5 * 60 * 1000;
const inFlight = new Map<string, Promise<unknown>>();

function getCache(key: string) {
  const e = cache.get(key);
  if (!e) return null;
  if (Date.now() - e.ts > TTL_MS) {
    cache.delete(key);
    return null;
  }
  return e.data;
}
function setCache(key: string, data: unknown) {
  cache.set(key, { ts: Date.now(), data });
  if (cache.size > 200) {
    const first = cache.keys().next().value;
    if (first) cache.delete(first);
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const lat = Number(searchParams.get("lat"));
  const lng = Number(searchParams.get("lng"));
  const radiusKmRaw = Number(searchParams.get("radius") || "2");
  const category = (searchParams.get("category") || "all_food").trim();
  const q = (searchParams.get("q") || "").trim();

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return NextResponse.json({ error: "Localização inválida. Selecione um local ou use sua localização." }, { status: 400 });
  }
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return NextResponse.json({ error: "Coordenadas fora do intervalo válido." }, { status: 400 });
  }

  const radiusKm = Math.min(10, Math.max(0.3, Number.isFinite(radiusKmRaw) ? radiusKmRaw : 2));
  const catDef = getCategoryDef(category);
  const cacheKey = `places:${lat.toFixed(3)}:${lng.toFixed(3)}:${Math.round(radiusKm * 1000)}:${catDef.key}:${q.toLowerCase()}`;
  const cached = getCache(cacheKey);
  if (cached) return NextResponse.json(cached);
  if (inFlight.has(cacheKey)) return NextResponse.json(await inFlight.get(cacheKey));

  const promise = (async () => {
    const engine = DiscoveryEngine.default();
    const result = await engine.search({ lat, lng, radiusKm, category: catDef.key, q });
    setCache(cacheKey, result);
    return result;
  })();

  inFlight.set(cacheKey, promise);
  try {
    return NextResponse.json(await promise);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro ao buscar lugares.";
    return NextResponse.json({ error: message }, { status: 502 });
  } finally {
    inFlight.delete(cacheKey);
  }
}
