"use client";

import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from "react-leaflet";
import L, { LatLngBoundsExpression } from "leaflet";
import { useEffect } from "react";
import type { Court } from "@/lib/types";

const icon = L.icon({
  iconUrl:
    "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl:
    "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl:
    "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

function FitBounds({ courts }: { courts: Court[] }) {
  const map = useMap();
  useEffect(() => {
    if (courts.length === 0) return;
    if (courts.length === 1) {
      map.setView([courts[0].latitude, courts[0].longitude], 16);
      return;
    }
    const bounds: LatLngBoundsExpression = courts.map(
      (c) => [c.latitude, c.longitude] as [number, number],
    );
    map.fitBounds(bounds, { padding: [40, 40] });
  }, [courts, map]);
  return null;
}

export function CourtMap({ courts }: { courts: Court[] }) {
  const fallback: [number, number] = [40.7473657, -73.9494891];
  const center: [number, number] =
    courts.length > 0
      ? [courts[0].latitude, courts[0].longitude]
      : fallback;
  return (
    <div className="h-64 w-full overflow-hidden">
      <MapContainer
        center={center}
        zoom={16}
        scrollWheelZoom={false}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds courts={courts} />
        {courts.map((c) => (
          <div key={c.id}>
            <Circle
              center={[c.latitude, c.longitude]}
              radius={c.radius_meters}
              pathOptions={{ color: "#10b981", fillOpacity: 0.15 }}
            />
            <Marker position={[c.latitude, c.longitude]} icon={icon}>
              <Popup>{c.name}</Popup>
            </Marker>
          </div>
        ))}
      </MapContainer>
    </div>
  );
}
