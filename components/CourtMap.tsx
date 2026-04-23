"use client";

import { MapContainer, TileLayer, Marker, Popup, Circle } from "react-leaflet";
import L from "leaflet";
import { MURRAY_PARK } from "@/lib/types";

// Fix default marker icons (Leaflet + Next.js asset pipeline)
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

export function CourtMap({ liveUsers }: { liveUsers: number }) {
  const center: [number, number] = [MURRAY_PARK.latitude, MURRAY_PARK.longitude];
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
        <Circle
          center={center}
          radius={MURRAY_PARK.radius_meters}
          pathOptions={{
            color: liveUsers > 0 ? "#10b981" : "#a1a1aa",
            fillOpacity: 0.15,
          }}
        />
        <Marker position={center} icon={icon}>
          <Popup>{MURRAY_PARK.name}</Popup>
        </Marker>
      </MapContainer>
    </div>
  );
}
