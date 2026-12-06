"use client";

import "leaflet/dist/leaflet.css";
import { useEffect } from "react";
import { CircleMarker, MapContainer, TileLayer, Tooltip, useMap, useMapEvents } from "react-leaflet";

export interface MapPlace {
  id: string;
  name: string;
  lat: number;
  lng: number;
  logCount?: number;
}

const TILE_URL =
  process.env.NEXT_PUBLIC_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

function Recenter({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], map.getZoom(), { animate: true });
  }, [lat, lng, map]);
  return null;
}

function ClickHandler({ onClick }: { onClick?: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e) => onClick?.(e.latlng.lat, e.latlng.lng) });
  return null;
}

export default function PlacesMap({
  center,
  places,
  selectedId,
  onSelect,
  onMapClick,
  pin,
  zoom = 15,
  className = "h-full w-full",
}: {
  center: { lat: number; lng: number };
  places: MapPlace[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  onMapClick?: (lat: number, lng: number) => void;
  pin?: { lat: number; lng: number } | null;
  zoom?: number;
  className?: string;
}) {
  return (
    <MapContainer
      center={[center.lat, center.lng]}
      zoom={zoom}
      scrollWheelZoom
      className={className}
      style={{ background: "#18181b" }}
    >
      <TileLayer
        url={TILE_URL}
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        maxZoom={19}
      />
      <Recenter lat={center.lat} lng={center.lng} />
      <ClickHandler onClick={onMapClick} />
      {/* You are here */}
      <CircleMarker
        center={[center.lat, center.lng]}
        radius={7}
        pathOptions={{ color: "#fff", weight: 3, fillColor: "#3b82f6", fillOpacity: 1 }}
      />
      {places.map((p) => {
        const selected = p.id === selectedId;
        const popular = (p.logCount ?? 0) > 0;
        return (
          <CircleMarker
            key={p.id}
            center={[p.lat, p.lng]}
            radius={selected ? 11 : popular ? 8 : 6}
            eventHandlers={{ click: () => onSelect?.(p.id) }}
            pathOptions={{
              color: selected ? "#fff" : "#111",
              weight: selected ? 3 : 1.5,
              fillColor: popular ? "#f97316" : "#a1a1aa",
              fillOpacity: 0.95,
            }}
          >
            <Tooltip direction="top" offset={[0, -6]}>
              {p.name}
            </Tooltip>
          </CircleMarker>
        );
      })}
      {pin && (
        <CircleMarker
          center={[pin.lat, pin.lng]}
          radius={10}
          pathOptions={{ color: "#fff", weight: 3, fillColor: "#f97316", fillOpacity: 1 }}
        />
      )}
    </MapContainer>
  );
}
