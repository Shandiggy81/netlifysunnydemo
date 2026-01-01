"use client";

import { useEffect, useRef, useState } from "react";
import type mapboxgl from "mapbox-gl";
import type { FeatureCollection, Point } from "geojson";
import { Badge } from "@/components/ui/badge";
import { Venue } from "@/types";

type Props = {
  venues: Venue[];
  heatmapPoints: Array<{ lat: number; lng: number; score: number }>;
};

const toGeoJson = (
  points: Array<{ lat: number; lng: number; score: number }>,
): FeatureCollection<Point, { intensity: number }> => ({
  type: "FeatureCollection",
  features: points.map((point) => ({
    type: "Feature",
    properties: { intensity: point.score },
    geometry: {
      type: "Point",
      coordinates: [point.lng, point.lat],
    },
  })),
});

export default function MapPanel({ venues, heatmapPoints }: Props) {
  const mapContainer = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (!mapContainer.current) return;
    if (!process.env.NEXT_PUBLIC_MAPBOX_TOKEN) {
      setError("Mapbox token missing. Add NEXT_PUBLIC_MAPBOX_TOKEN in Settings.");
      return;
    }
    if (mapRef.current) return;
    let isMounted = true;
    import("mapbox-gl").then((mapboxgl) => {
      if (!isMounted) return;
      const mapbox = mapboxgl.default;
      mapbox.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? "";
      const map = new mapbox.Map({
        container: mapContainer.current as HTMLDivElement,
        style: "mapbox://styles/mapbox/light-v11",
        center: [144.9631, -37.8136],
        zoom: 10.3,
      });
      map.addControl(new mapbox.NavigationControl());
      map.on("load", () => {
        map.addSource("heatmap", {
          type: "geojson",
          data: toGeoJson(heatmapPoints),
        });
        map.addLayer({
          id: "heatmap-layer",
          type: "heatmap",
          source: "heatmap",
          paint: {
            "heatmap-weight": ["interpolate", ["linear"], ["get", "intensity"], 0, 0, 100, 1],
            "heatmap-intensity": 0.9,
            "heatmap-radius": 40,
            "heatmap-opacity": 0.65,
          },
        });
        venues.forEach((venue) => {
          if (!venue.lat || !venue.lng) return;
          const popup = new mapbox.Popup({ offset: 12 }).setText(venue.name);
          new mapbox.Marker({ color: "#f97316" })
            .setLngLat([venue.lng, venue.lat])
            .setPopup(popup)
            .addTo(map);
        });
      });
      mapRef.current = map;
    });
    return () => {
      isMounted = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [heatmapPoints, venues]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    const source = map.getSource("heatmap") as mapboxgl.GeoJSONSource | undefined;
    if (source) {
      source.setData(toGeoJson(heatmapPoints));
    }
  }, [heatmapPoints]);

  if (error) {
    return (
      <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Badge variant="secondary">Heatmap cached for 10 min</Badge>
        <span>Hover pins for venue names.</span>
      </div>
      <div ref={mapContainer} className="h-96 w-full overflow-hidden rounded-xl border" />
    </div>
  );
}
