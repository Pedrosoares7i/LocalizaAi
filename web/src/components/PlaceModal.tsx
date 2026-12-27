"use client";

import { Place } from "@/types/place";
import { useEffect } from "react";

export default function PlaceModal({
  place,
  onClose,
}: {
  place: Place | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!place) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [place, onClose]);

  if (!place) return null;

  const osmUrl = `https://www.openstreetmap.org/?mlat=${place.lat}&mlon=${place.lng}#map=18/${place.lat}/${place.lng}`;
  const osmDirectionsUrl = `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=%3B${place.lat}%2C${place.lng}`;
  const whatsappUrl = place.whatsapp
    ? `https://wa.me/${place.whatsapp}?text=${encodeURIComponent(`Olá! Vi o ${place.name} no Localiza Aí e gostaria de mais informações.`)}`
    : null;
  const tel = place.phone ? place.phone.replace(/[^\d+]/g, "") : "";
  const hasImage = !!place.image;
  const hasRating = place.rating > 0;
  const addressText = place.address && place.address !== "Endereço não informado" ? place.address : "Endereço não informado";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={place.name}
    >
      <div className="absolute inset-0 bg-[#1f2937]/40 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative bg-[#fbf7f2] w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl shadow-2xl border border-[var(--line)]">
        <div className="relative h-64 sm:h-72 bg-[#f3ece6]">
          {hasImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={place.image} alt={place.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#fbf2ee] to-[#efe2d8]">
              <div className="text-center">
                <div className="text-5xl mb-2" aria-hidden="true">📍</div>
                <p className="text-sm text-[#8a7a6d]">{place.categories[0] || "Local"}</p>
              </div>
            </div>
          )}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/95 text-[#1f2937] flex items-center justify-center shadow hover:bg-white transition-colors"
            aria-label="Fechar"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          <div className="absolute bottom-4 left-4 flex gap-2">
            {place.source === "osm" && !place.openingHours ? (
              <span className="px-3 py-1.5 rounded-full text-xs font-semibold bg-white text-[#6b5f55] border border-gray-200">
                Dados do OpenStreetMap
              </span>
            ) : (
              <span
                className={`px-3 py-1.5 rounded-full text-xs font-semibold ${
                  place.isOpen
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-white text-gray-600 border border-gray-200"
                }`}
              >
                {place.isOpen
                  ? `Aberto agora${place.closesAt ? ` · fecha às ${place.closesAt}` : ""}`
                  : place.openingHours ? "Ver horário" : `Fechado${place.opensAt ? ` · abre às ${place.opensAt}` : ""}`}
              </span>
            )}
            {place.nameMissing && (
              <span className="px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                Nome não informado
              </span>
            )}
          </div>
        </div>

        <div className="p-6 sm:p-7">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--brand)] mb-1.5">
            {place.categories.join(" · ")}
          </p>
          <div className="flex items-start justify-between gap-4">
            <h2 className={`text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight ${place.nameMissing ? "text-[#6b7280] italic" : "text-[#1f2937]"}`}>
              {place.name}
            </h2>
            {hasRating && (
              <div className="flex items-center gap-1.5 shrink-0 bg-amber-50 text-amber-800 px-3 py-1.5 rounded-xl border border-amber-100">
                <svg className="w-4 h-4 fill-amber-400 text-amber-400" viewBox="0 0 20 20" aria-hidden="true">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
                <span className="font-bold">{place.rating.toFixed(1)}</span>
                {place.reviewsCount > 0 && <span className="text-amber-700/70 text-sm">({place.reviewsCount})</span>}
              </div>
            )}
          </div>

          {place.nameMissing && (
            <p className="mt-2 text-sm text-amber-800 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
              Este estabelecimento consta no OpenStreetMap, mas o nome não foi informado na fonte.
            </p>
          )}

          <p className="mt-4 text-[15px] text-[#5f5a55] leading-relaxed">{place.description}</p>

          <div className="mt-5 flex flex-wrap gap-2">
            {place.tags.map((tag) => (
              <span key={tag} className="px-2.5 py-1 rounded-lg bg-white text-[#6b5f55] text-xs border border-[var(--line)]">
                {tag}
              </span>
            ))}
            {place.delivery && (
              <span className="px-2.5 py-1 rounded-lg bg-[#f0faf4] text-[#4d7c5f] text-xs border border-[#dcefe3]">Entrega</span>
            )}
            {place.takeout && (
              <span className="px-2.5 py-1 rounded-lg bg-[#f0faf4] text-[#4d7c5f] text-xs border border-[#dcefe3]">Para levar</span>
            )}
          </div>

          <div className="mt-6 grid sm:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-[var(--line)] p-4 space-y-3">
              <h3 className="text-sm font-semibold text-[#1f2937]">Informações</h3>
              <div className="flex gap-3 text-sm">
                <span className="text-[#b08968] mt-0.5">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" /></svg>
                </span>
                <div>
                  <p className="text-[#1f2937]">{addressText}</p>
                  <p className="text-[var(--muted)]">{[place.neighborhood !== "Região" ? place.neighborhood : "", place.city].filter(Boolean).join(", ") || "Localização no mapa"}</p>
                  {place.distanceKm > 0 && <p className="text-[var(--muted)] text-xs mt-0.5">{place.distanceKm.toFixed(1)} km do ponto selecionado</p>}
                </div>
              </div>

              <div className="flex gap-3 text-sm">
                <span className="text-[#b08968] mt-0.5">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </span>
                <p className={place.openingHours ? "text-[#1f2937]" : "text-[#9a8f86]"}>{place.openingHours || "Horário não informado"}</p>
              </div>

              <div className="flex gap-3 text-sm">
                <span className="text-[#b08968] mt-0.5">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" /></svg>
                </span>
                <p className={place.phone ? "text-[#1f2937]" : "text-[#9a8f86]"}>{place.phone || "Telefone não informado"}</p>
              </div>

              <div className="flex gap-3 text-sm">
                <span className="text-[#b08968] mt-0.5">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582" /></svg>
                </span>
                {place.website ? (
                  <a href={place.website} target="_blank" rel="noopener noreferrer" className="text-[var(--brand)] underline underline-offset-2 break-all">
                    {place.website.replace(/^https?:\/\//, "")}
                  </a>
                ) : (
                  <p className="text-[#9a8f86]">Site não informado</p>
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[var(--line)] p-4 flex flex-col justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-[#1f2937]">Como chegar / contato</h3>
                <p className="mt-2 text-sm text-[var(--muted)] leading-relaxed">
                  Abra no OpenStreetMap para ver o local no mapa e traçar rota.
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <a
                  href={osmDirectionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--brand)] text-white font-semibold text-sm hover:bg-[var(--brand-dark)] transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M9 6.75V15m6-6v8.25m.503 3.498l4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 00-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c.317-.159.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0z" /></svg>
                  Ver rota (OpenStreetMap)
                </a>
                <a
                  href={osmUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#1f2937] font-semibold text-sm border border-[var(--line)] hover:bg-[#faf6f2] transition-colors"
                >
                  Ver no OpenStreetMap
                </a>
                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#eef8f1] text-[#2f6b45] font-semibold text-sm border border-[#d7eadc] hover:bg-[#e6f4ea] transition-colors"
                  >
                    Chamar no WhatsApp
                  </a>
                )}
                {tel && (
                  <a
                    href={`tel:${tel}`}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#1f2937] font-semibold text-sm border border-[var(--line)] hover:bg-[#faf6f2] transition-colors"
                  >
                    Ligar
                  </a>
                )}
              </div>
              <p className="text-[11px] text-[#9a8f86]">
                Fonte: © OpenStreetMap contributors ({place.source || "osm"}). Dados podem estar incompletos.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
