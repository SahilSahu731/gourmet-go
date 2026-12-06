"use client";

import dynamic from "next/dynamic";

const PlacesMap = dynamic(() => import("./PlacesMap"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-zinc-900" />,
});

export default function MiniMap({ lat, lng, name }: { lat: number; lng: number; name: string }) {
  return (
    <PlacesMap
      center={{ lat, lng }}
      places={[{ id: "here", name, lat, lng, logCount: 1 }]}
      selectedId="here"
      zoom={16}
    />
  );
}
