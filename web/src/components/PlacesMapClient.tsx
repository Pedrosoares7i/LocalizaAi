"use client";

import dynamic from "next/dynamic";
import type { Place } from "@/types/place";

const MapInner = dynamic(() => import("./PlacesMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-[#f3ece6] text-[#7c6a5a] text-sm">
      Carregando mapa...
    </div>
  ),
});

export default function PlacesMapClient(props: {
  center: { lat: number; lng: number };
  places: Place[];
  selectedId?: string | null;
  onSelect: (p: Place) => void;
}) {
  return <MapInner {...props} />;
}
