import { NextRequest, NextResponse } from "next/server";

type NominatimItem = {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
  type?: string;
  class?: string;
  importance?: number;
  address?: Record<string, string>;
  boundingbox?: [string, string, string, string];
};

type CacheEntry = { ts: number; data: unknown };
const cache = new Map<string, CacheEntry>();
const TTL_MS = 10 * 60 * 1000;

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
  const q = (searchParams.get("q") || "").trim();
  if (!q || q.length < 2) {
    return NextResponse.json(
      { error: "Digite um local para buscar (cidade, bairro, endereço ou ponto de referência)." },
      { status: 400 }
    );
  }

  const key = `geo:${q.toLowerCase()}`;
  const cached = getCache(key);
  if (cached) return NextResponse.json(cached);

  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("limit", "6");
  url.searchParams.set("q", q);

  try {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 10000);
    const r = await fetch(url.toString(), {
      signal: controller.signal,
      headers: {
        "User-Agent": "LocalizaAi/1.0 (local development; place discovery app)",
        "Accept-Language": "pt-BR,pt,en;q=0.8",
        Accept: "application/json",
      },
      cache: "no-store",
    });
    clearTimeout(t);

    if (!r.ok) {
      return NextResponse.json(
        { error: `Serviço de geocodificação indisponível (${r.status}). Tente novamente em instantes.` },
        { status: 502 }
      );
    }

    const items = (await r.json()) as NominatimItem[];
    const results = (items || []).map((it) => {
      const a = it.address || {};
      const city = a.city || a.town || a.village || a.municipality || a.hamlet || a.county || "";
      const state = a.state || a.region || a.state_district || "";
      const country = a.country || "";
      const neighborhood = a.suburb || a.neighbourhood || a.quarter || a.city_district || a.road || "";
      const shortParts = [neighborhood, city, state, country].filter(Boolean);
      return {
        id: String(it.place_id),
        displayName: it.display_name,
        shortName: shortParts.length ? Array.from(new Set(shortParts)).join(", ") : it.display_name,
        lat: Number(it.lat),
        lon: Number(it.lon),
        type: it.type || it.class || "local",
        city,
        state,
        country,
        boundingbox: it.boundingbox || null,
      };
    });

    const payload = { results, source: "nominatim" };
    setCache(key, payload);
    return NextResponse.json(payload);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro ao buscar localização.";
    const isTimeout = message.toLowerCase().includes("abort");
    return NextResponse.json(
      {
        error: isTimeout
          ? "A busca de localização demorou demais. Tente novamente."
          : "Não foi possível buscar a localização. Verifique sua conexão e tente novamente.",
      },
      { status: 502 }
    );
  }
}
