"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Place } from "@/types/place";
import PlaceCard from "@/components/PlaceCard";
import PlaceModal from "@/components/PlaceModal";
import PlacesMapClient from "@/components/PlacesMapClient";
import { CATEGORY_DEFS, getCategoryDef, type CategoryKey } from "@/lib/categories";

type SortKey = "relevance" | "distance" | "name";

type GeoResult = {
  id: string;
  displayName: string;
  shortName: string;
  lat: number;
  lon: number;
  type: string;
};


const DEFAULT_ZOOMED_CENTER = { lat: -23.5505, lng: -46.6333 }; // initial friendly view; user can search anywhere

export default function Home() {
  const [query, setQuery] = useState("");
  const [locationQuery, setLocationQuery] = useState("");
  const [geoResults, setGeoResults] = useState<GeoResult[]>([]);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [showGeoResults, setShowGeoResults] = useState(false);

  const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lng: number; label: string } | null>(null);
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number }>(DEFAULT_ZOOMED_CENTER);

  const [category, setCategory] = useState<CategoryKey>("all_food");
  const [radiusKm, setRadiusKm] = useState<number>(2);
  const [sortBy, setSortBy] = useState<SortKey>("relevance");
  const [meta, setMeta] = useState<{ partial?: boolean; partialReason?: string; totalAfterDedupe?: number } | null>(null);

  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const [selected, setSelected] = useState<Place | null>(null);
  const [locationStatus, setLocationStatus] = useState<"idle" | "loading" | "granted" | "denied" | "unsupported">("idle");

  const abortRef = useRef<AbortController | null>(null);

  async function searchLocation() {
    const q = locationQuery.trim();
    if (q.length < 2) {
      setGeoError("Digite um local para buscar (cidade, bairro, endereÃ§o ou ponto de referÃªncia).");
      return;
    }
    setGeoLoading(true);
    setGeoError(null);
    setShowGeoResults(true);
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      if (!res.ok) {
        setGeoError(data.error || "NÃ£o foi possÃ­vel buscar o local.");
        setGeoResults([]);
        return;
      }
      const results = (data.results || []) as GeoResult[];
      setGeoResults(results);
      if (results.length === 0) setGeoError("Nenhum local encontrado. Tente outro termo (ex.: bairro, cidade, endereÃ§o).");
    } catch {
      setGeoError("Erro ao buscar localizaÃ§Ã£o. Verifique sua conexÃ£o.");
    } finally {
      setGeoLoading(false);
    }
  }

  function pickLocation(r: GeoResult) {
    const loc = { lat: r.lat, lng: r.lon, label: r.shortName || r.displayName };
    setSelectedLocation(loc);
    setMapCenter({ lat: r.lat, lng: r.lon });
    setLocationQuery(r.shortName || r.displayName);
    setShowGeoResults(false);
    setGeoResults([]);
  }

  function requestLocation() {
    if (!("geolocation" in navigator)) {
      setLocationStatus("unsupported");
      setError("GeolocalizaÃ§Ã£o nÃ£o Ã© suportada neste navegador.");
      return;
    }
    setLocationStatus("loading");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude, label: "Minha localizaÃ§Ã£o" };
        setSelectedLocation(loc);
        setMapCenter({ lat: loc.lat, lng: loc.lng });
        setLocationStatus("granted");
        setLocationQuery("Minha localizaÃ§Ã£o");
      },
      (err) => {
        setLocationStatus("denied");
        setError(
          err.code === err.PERMISSION_DENIED
            ? "PermissÃ£o de localizaÃ§Ã£o negada. VocÃª pode buscar manualmente por qualquer lugar do mundo."
            : "NÃ£o foi possÃ­vel obter sua localizaÃ§Ã£o. Tente buscar manualmente."
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function fetchPlaces(loc?: { lat: number; lng: number; label: string } | null) {
    const target = loc ?? selectedLocation;
    if (!target) {
      setError("Selecione uma localizaÃ§Ã£o (use sua localizaÃ§Ã£o ou busque um lugar no mundo).");
      return;
    }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    setHasSearched(true);
    try {
      const params = new URLSearchParams();
      params.set("lat", String(target.lat));
      params.set("lng", String(target.lng));
      params.set("radius", String(radiusKm));
      params.set("category", category);
      if (query.trim()) params.set("q", query.trim());
      const res = await fetch(`/api/places?${params.toString()}`, { signal: controller.signal });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "NÃ£o foi possÃ­vel buscar lugares.");
        setPlaces([]);
        setMeta(null);
        return;
      }
      setPlaces((data.places || []) as Place[]);
      setMeta({ partial: !!data.partial, partialReason: data.partialReason, totalAfterDedupe: data.meta?.totalAfterDedupe });
    } catch (e: unknown) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      setError(e instanceof Error ? e.message : "Erro ao buscar lugares.");
      setPlaces([]);
    } finally {
      setLoading(false);
    }
  }

  // Auto-fetch when location or category/radius changes after a location is selected
  useEffect(() => {
    if (selectedLocation) {
      fetchPlaces(selectedLocation);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedLocation, category, radiusKm]);

  const sorted = useMemo(() => {
    const list = [...places];
    if (sortBy === "name") list.sort((a, b) => a.name.localeCompare(b.name));
    else if (sortBy === "distance") list.sort((a, b) => a.distanceKm - b.distanceKm);
    // relevance: keep API order (already ranked)
    return list;
  }, [places, sortBy]);

  const catDef = getCategoryDef(category);
  const foodCategories = CATEGORY_DEFS.filter((c) => c.group === "food");
  const serviceCategories = CATEGORY_DEFS.filter((c) => c.group === "services");

  return (
    <div className="min-h-screen relative">
      <header className="sticky top-0 z-40 backdrop-blur-md bg-[#fbf7f2]/85 border-b border-[var(--line)]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--brand)] flex items-center justify-center text-white shadow-sm">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
              </svg>
            </div>
            <span className="font-extrabold text-xl tracking-tight text-[#1f2937]">
              Localiza <span className="text-[var(--brand)]">AÃ­</span>
            </span>
          </div>
          <nav className="hidden sm:flex items-center gap-6 text-sm text-[#5f5a55]">
            <a href="#explorar" className="hover:text-[var(--brand)] transition-colors">Explorar</a>
            <a href="#como-funciona" className="hover:text-[var(--brand)] transition-colors">Como funciona</a>
          </nav>
          <a href="#explorar" className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[var(--brand)] text-white text-sm font-semibold hover:bg-[var(--brand-dark)] transition-colors shadow-sm">
            Encontrar agora
          </a>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
          <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-[#fde9e1] blur-3xl opacity-70" />
          <div className="absolute top-32 -left-16 w-72 h-72 rounded-full bg-[#f6efe6] blur-3xl opacity-80" />
        </div>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-10 pb-8 sm:pt-16 sm:pb-10 relative">
          <div className="max-w-3xl">
                        <p className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[var(--line)] text-sm text-[#7c6a5a] mb-5 shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Funciona em qualquer lugar do mundo
            </p>
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-[#1f2937] leading-[1.08] text-balance">
              Bateu a fome? <span className="text-[var(--brand)]">Localiza Aí.</span>
            </h1>
            <p className="mt-5 text-lg sm:text-xl text-[#5f5a55] max-w-2xl leading-relaxed">
              Encontre lugares para comer perto de você — ou em qualquer cidade do mundo. Ideal para viagens, reuniões fora da cidade ou o dia a dia.
            </p>
          </div>

          <div id="explorar" className="mt-8 bg-white rounded-2xl border border-[var(--line)] shadow-[0_8px_30px_rgba(31,41,55,0.06)] p-3 sm:p-4 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="relative">
                <label className="block text-xs font-semibold text-[#7c6a5a] mb-1.5">Onde? (cidade, bairro, endereÃ§o, ponto de referÃªncia)</label>
                <div className="flex gap-2">
                  <div className="flex-1 flex items-center gap-2 px-3 py-2.5 rounded-xl border border-[var(--line)] bg-[#fffdfa]">
                    <svg className="w-5 h-5 text-[#b08968] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
                    </svg>
                    <input
                      type="text"
                      value={locationQuery}
                      onChange={(e) => { setLocationQuery(e.target.value); setShowGeoResults(false); }}
                      onKeyDown={(e) => e.key === "Enter" && searchLocation()}
                      placeholder="Ex.: JaÃº, SP / Paris, France / Rua Augusta, SÃ£o Paulo"
                      className="w-full bg-transparent outline-none text-[#1f2937] placeholder:text-[#a89f96] text-[15px]"
                    />
                  </div>
                  <button onClick={searchLocation} disabled={geoLoading} className="px-4 py-2.5 rounded-xl border border-[var(--line)] bg-white text-[#5f5a55] font-medium hover:bg-[#faf6f2] transition-colors disabled:opacity-60">
                    {geoLoading ? "..." : "Buscar local"}
                  </button>
                </div>
                {showGeoResults && (geoResults.length > 0 || geoError) && (
                  <div className="absolute z-20 mt-1 w-full bg-white border border-[var(--line)] rounded-xl shadow-lg overflow-hidden">
                    {geoError && <p className="px-3 py-2 text-sm text-amber-700 bg-amber-50">{geoError}</p>}
                    {geoResults.map((r) => (
                      <button key={r.id} onClick={() => pickLocation(r)} className="w-full text-left px-3 py-2.5 hover:bg-[#faf6f2] border-b border-[#f5efea] last:border-b-0">
                        <p className="text-sm text-[#1f2937] line-clamp-1">{r.shortName}</p>
                        <p className="text-xs text-[#8a7f76] line-clamp-1">{r.displayName}</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#7c6a5a] mb-1.5">O que vocÃª procura? (opcional)</label>
                <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-[var(--line)] bg-[#fffdfa]">
                  <svg className="w-5 h-5 text-[#b08968] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                  </svg>
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && fetchPlaces()}
                    placeholder="Nome ou termo (ex.: pizza, sushi, burger)"
                    className="w-full bg-transparent outline-none text-[#1f2937] placeholder:text-[#a89f96] text-[15px]"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={requestLocation} className="inline-flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium text-[#6b5f55] bg-[#faf6f2] border border-[var(--line)] hover:border-[#e8cfc2] transition-colors">
                <svg className="w-4 h-4 text-[var(--brand)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
                  <circle cx="12" cy="12" r="3" /><path strokeLinecap="round" d="M12 2v3m0 14v3m10-10h-3M5 12H2" />
                </svg>
                {locationStatus === "granted" ? "LocalizaÃ§Ã£o ativada" : locationStatus === "loading" ? "Obtendo localizaÃ§Ã£o..." : locationStatus === "denied" ? "PermissÃ£o negada (tentar)" : "Usar minha localizaÃ§Ã£o"}
              </button>

              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[#faf6f2] border border-[var(--line)] text-sm text-[#5f5a55]">
                <span>Raio:</span>
                <select value={radiusKm} onChange={(e) => setRadiusKm(Number(e.target.value))} className="bg-transparent outline-none text-[#1f2937] font-medium">
                  {[0.5, 1, 2, 3, 5, 10].map((r) => (
                    <option key={r} value={r}>{r} km</option>
                  ))}
                </select>
              </label>

              <button onClick={() => fetchPlaces()} disabled={loading} className="ml-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[var(--brand)] text-white font-semibold hover:bg-[var(--brand-dark)] transition-colors disabled:opacity-70">
                {loading ? "Buscando..." : "Buscar lugares"}
              </button>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <span className="text-xs text-[#a89f96] self-center mr-1">Comer & beber:</span>
              {foodCategories.map((c) => (
                <button key={c.key} onClick={() => setCategory(c.key)} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm border transition-all ${category === c.key ? "bg-[var(--brand)] text-white border-[var(--brand)]" : "bg-white text-[#5f5a55] border-[var(--line)] hover:border-[#e8cfc2]"}`}>
                  <span aria-hidden="true">{c.icon}</span>{c.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <span className="text-xs text-[#a89f96] self-center mr-1">Outros:</span>
              {serviceCategories.map((c) => (
                <button key={c.key} onClick={() => setCategory(c.key)} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm border transition-all ${category === c.key ? "bg-[var(--brand)] text-white border-[var(--brand)]" : "bg-white text-[#5f5a55] border-[var(--line)] hover:border-[#e8cfc2]"}`}>
                  <span aria-hidden="true">{c.icon}</span>{c.label}
                </button>
              ))}
            </div>

            {selectedLocation && (
              <p className="text-xs text-[#7c6a5a]">
                Local selecionado: <span className="font-medium text-[#5f5a55]">{selectedLocation.label}</span>
              </p>
            )}
            <p className="text-xs text-[#a89f96]">
              Dica: para o cenário &quot;reunião em outra cidade&quot;, busque a cidade (ex.: &quot;Jaú, SP&quot;), selecione o resultado e escolha uma categoria.
            </p>
          </div>

          {error && (
            <div className="mt-4 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm flex items-start justify-between gap-3">
              <span>{error}</span>
              <button onClick={() => fetchPlaces()} className="shrink-0 font-semibold underline">Tentar novamente</button>
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 pb-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-5">
          <div>
            <p className="text-sm font-semibold text-[var(--brand)] uppercase tracking-wider mb-1">Resultados</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1f2937] tracking-tight">
              {catDef.icon} {catDef.label}
            </h2>
                        <div className="mt-1 text-[#6b7280]">
              <p>{loading ? "Buscando lugares no OpenStreetMap..." : hasSearched ? `${sorted.length} ${sorted.length === 1 ? "lugar encontrado" : "lugares encontrados"}${selectedLocation ? ` perto de ${selectedLocation.label}` : ""}` : "Escolha uma localização para buscar lugares."}</p>
              {meta?.partial && meta.partialReason && <p className="mt-1 text-amber-700 text-xs">{meta.partialReason}</p>}
              {!loading && hasSearched && !meta?.partial && <p className="mt-1 text-[#a89f96] text-xs">Ordenação padrão: relevância (distância, correspondência e completude dos dados).</p>}
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-sm text-[#5f5a55]">
            <span className="text-[#a89f96]">Ordenar:</span>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value as SortKey)} className="px-3 py-2 rounded-xl bg-white border border-[var(--line)] text-[#1f2937] outline-none">
              <option value="relevance">Relevância</option>
              <option value="distance">Mais próximos</option>
              <option value="name">Nome (A-Z)</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          <div className="space-y-4">
            {loading ? (
              <div className="bg-white border border-[var(--line)] rounded-2xl p-8 text-center text-[#6b7280]">
                <div className="w-10 h-10 mx-auto mb-3 rounded-full border-2 border-[#f0e0d8] border-t-[var(--brand)] animate-spin" />
                Buscando lugares no OpenStreetMap...
              </div>
            ) : sorted.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-4">
                {sorted.map((place) => (
                  <PlaceCard key={place.id} place={place} onSelect={setSelected} />
                ))}
              </div>
            ) : (
              <div className="bg-white border border-[var(--line)] rounded-2xl p-10 text-center">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-[#fbf2ee] text-[var(--brand)] flex items-center justify-center mb-4">
                  <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
                  </svg>
                </div>
                <h3 className="text-lg font-bold text-[#1f2937]">
                  {hasSearched ? "Nenhum lugar encontrado" : "Pronto para explorar"}
                </h3>
                                <p className="mt-2 text-[#6b7280] text-sm max-w-sm mx-auto">
                  {hasSearched
                    ? "Não encontramos resultados nessa área/categoria. Tente aumentar o raio, mudar a categoria ou buscar outro local. A cobertura depende dos dados cadastrados no OpenStreetMap."
                    : "Use sua localização ou busque qualquer lugar do mundo para descobrir estabelecimentos próximos."}
                </p>
              </div>
            )}
          </div>

          <div className="lg:sticky lg:top-20">
            <div className="bg-white border border-[var(--line)] rounded-2xl overflow-hidden shadow-sm">
              <div className="h-[420px] sm:h-[520px]">
                <PlacesMapClient
                  center={selectedLocation ? { lat: selectedLocation.lat, lng: selectedLocation.lng } : mapCenter}
                  places={sorted}
                  selectedId={selected?.id || null}
                  onSelect={setSelected}
                />
              </div>
              <div className="px-3 py-2 border-t border-[var(--line)] flex items-center justify-between gap-2 text-xs text-[#8a7f76] bg-[#fffdfa]">
                <span>Mapa: Â© OpenStreetMap contributors</span>
                <span>{sorted.length} marcador(es)</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="como-funciona" className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
        <div className="bg-white border border-[var(--line)] rounded-3xl p-8 sm:p-10">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-[var(--brand)] uppercase tracking-wider mb-1">Como funciona</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1f2937] tracking-tight">Achar onde comer, em qualquer lugar</h2>
            <p className="mt-2 text-[#6b7280]">Do &quot;o que vamos comer?&quot; atÃ© a mesa em trÃªs passos â€” no seu bairro ou em outra cidade.</p>
          </div>
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: "ðŸ”Ž", title: "Escolha o local", desc: "Use sua localizaÃ§Ã£o atual ou busque qualquer cidade, bairro, endereÃ§o ou ponto de referÃªncia no mundo." },
              { icon: "ðŸ“", title: "Explore no mapa", desc: "Filtre por categoria e raio, veja os resultados no mapa e na lista com detalhes do OpenStreetMap." },
              { icon: "ðŸ½ï¸", title: "VÃ¡ atÃ© o lugar", desc: "Abra os detalhes e veja endereÃ§o, telefone, site e horÃ¡rio (quando disponÃ­veis)." },
            ].map((step, i) => (
              <div key={step.title} className="flex gap-4">
                <div className="w-12 h-12 rounded-2xl bg-[#fbf2ee] flex items-center justify-center text-2xl shrink-0 border border-[#f5e6df]">
                  <span aria-hidden="true">{step.icon}</span>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[var(--brand)] mb-0.5">Passo {i + 1}</p>
                  <h3 className="font-bold text-[#1f2937]">{step.title}</h3>
                  <p className="mt-1 text-sm text-[#6b7280] leading-relaxed">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-[var(--line)] bg-white/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-[#6b7280]">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[var(--brand)] flex items-center justify-center text-white">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
              </svg>
            </div>
            <span className="font-semibold text-[#1f2937]">Localiza AÃ­</span>
            <span className="text-[#c9beb4]">Â·</span>
            <span>Encontre onde comer, em qualquer lugar do mundo.</span>
          </div>
          <p>Dados do mapa Â© OpenStreetMap contributors. MVP em desenvolvimento.</p>
        </div>
      </footer>

      <PlaceModal place={selected} onClose={() => setSelected(null)} />
    </div>
  );
}


