"use client";

import { Place } from "@/types/place";

export default function PlaceCard({
  place,
  onSelect,
}: {
  place: Place;
  onSelect: (p: Place) => void;
}) {
  const hasImage = !!place.image;
  const hasRating = place.rating > 0;
  const showOpenStatus = place.source !== "osm" || place.openingHours;
  const isIncomplete = !place.phone && !place.website && !place.openingHours;

  return (
    <button
      onClick={() => onSelect(place)}
      className="group text-left bg-white rounded-2xl border border-[var(--line)] overflow-hidden hover:shadow-[0_8px_30px_rgba(31,41,55,0.08)] hover:-translate-y-0.5 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]"
    >
      <div className="relative h-44 overflow-hidden bg-[#f3ece6]">
        {hasImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={place.image}
            alt={place.name}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#fbf2ee] to-[#f3e8df]">
            <div className="text-center px-4">
              <div className="text-3xl mb-2" aria-hidden="true">📍</div>
              <p className="text-xs text-[#a08979] line-clamp-2">{place.categories[0] || "Local"}</p>
            </div>
          </div>
        )}
        <div className="absolute top-3 left-3 flex gap-2">
          {showOpenStatus ? (
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-semibold backdrop-blur-sm ${
                place.isOpen
                  ? "bg-emerald-50/95 text-emerald-700 border border-emerald-200"
                  : "bg-white/95 text-gray-600 border border-gray-200"
              }`}
            >
              {place.isOpen ? "Aberto agora" : place.openingHours ? "Ver horário" : `Fechado${place.opensAt ? ` · abre ${place.opensAt}` : ""}`}
            </span>
          ) : (
            <span className="px-2.5 py-1 rounded-full text-xs font-semibold backdrop-blur-sm bg-white/95 text-[#7c6a5a] border border-[#eadfd6]">
              OpenStreetMap
            </span>
          )}
        </div>
        {place.nameMissing && (
          <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-medium bg-amber-50/95 text-amber-800 border border-amber-200">
            Nome não informado
          </span>
        )}
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--brand)] mb-1">
              {place.categories.join(" · ")}
            </p>
            <h3 className={`font-bold text-[17px] leading-tight truncate ${place.nameMissing ? "text-[#6b7280] italic" : "text-[#1f2937]"}`}>
              {place.name}
            </h3>
          </div>
          {hasRating && (
            <div className="flex items-center gap-1 shrink-0 bg-amber-50 text-amber-700 px-2 py-1 rounded-lg border border-amber-100">
              <svg className="w-3.5 h-3.5 fill-amber-400 text-amber-400" viewBox="0 0 20 20" aria-hidden="true">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
              <span className="text-sm font-semibold">{place.rating.toFixed(1)}</span>
            </div>
          )}
        </div>

        <p className="mt-2 text-sm text-[var(--muted)] line-clamp-2 leading-relaxed">
          {place.address && place.address !== "Endereço não informado" ? place.address : place.description}
        </p>

        <div className="mt-3 flex items-center justify-between gap-2 text-xs text-[var(--muted)]">
          <div className="flex items-center gap-1.5 min-w-0">
            <svg className="w-3.5 h-3.5 shrink-0 text-[#b08968]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
            </svg>
            <span className="truncate">
              {place.neighborhood && place.neighborhood !== "Região" ? `${place.neighborhood} · ` : ""}{place.distanceKm > 0 ? `${place.distanceKm.toFixed(1)} km` : "distância indisponível"}
            </span>
          </div>
          {isIncomplete && place.source === "osm" && (
            <span className="text-[10px] text-[#a89f96]">Dados limitados</span>
          )}
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {place.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="px-2 py-0.5 rounded-md bg-[#faf6f2] text-[#7c6a5a] text-[11px] border border-[#f0e8e1]"
            >
              {tag}
            </span>
          ))}
          {place.delivery && (
            <span className="px-2 py-0.5 rounded-md bg-[#f0faf4] text-[#4d7c5f] text-[11px] border border-[#dcefe3]">
              Entrega
            </span>
          )}
        </div>
      </div>
    </button>
  );
}
