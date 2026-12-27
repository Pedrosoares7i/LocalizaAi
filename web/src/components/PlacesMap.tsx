"use client";

import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import { useEffect } from "react";
import type { Place } from "@/types/place";

const icon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const selectedIcon = L.icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-orange.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

function Recenter({ lat, lng, zoom }: { lat: number; lng: number; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], zoom);
  }, [lat, lng, zoom, map]);
  return null;
}

export default function PlacesMap({
  center,
  places,
  selectedId,
  onSelect,
}: {
  center: { lat: number; lng: number };
  places: Place[];
  selectedId?: string | null;
  onSelect: (p: Place) => void;
}) {
  const zoom = places.length > 0 ? 14 : 13;
  return (
    <MapContainer
      center={[center.lat, center.lng]}
      zoom={zoom}
      scrollWheelZoom={true}
      className="w-full h-full"
      style={{ width: "100%", height: "100%" }}
    >
      <Recenter lat={center.lat} lng={center.lng} zoom={zoom} />
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {places.map((p) => (
        <Marker
          key={p.id}
          position={[p.lat, p.lng]}
          icon={selectedId === p.id ? selectedIcon : icon}
          eventHandlers={{ click: () => onSelect(p) }}
        >
          <Popup>
            <div className="text-sm" style={{ minWidth: 180 }}>
              <p className="font-semibold" style={{ margin: 0 }}>{p.name}</p>
              <p style={{ margin: "4px 0", color: "#6b7280" }}>{p.categories.join(" · ")}</p>
              {p.address && <p style={{ margin: "4px 0" }}>{p.address}</p>}
              {p.phone && <p style={{ margin: "4px 0" }}>📞 {p.phone}</p>}
              {p.openingHours && <p style={{ margin: "4px 0" }}>🕒 {p.openingHours}</p>}
              {p.website && (
                <p style={{ margin: "4px 0" }}>
                  <a href={p.website} target="_blank" rel="noreferrer">Site</a>
                </p>
              )}
              <button
                onClick={() => onSelect(p)}
                style={{ marginTop: 6, color: "#e85d2a", fontWeight: 600, background: "none", border: "none", padding: 0, cursor: "pointer" }}
              >
                Ver detalhes
              </button>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
