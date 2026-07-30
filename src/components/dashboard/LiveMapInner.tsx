"use client";

import { useEffect, useMemo } from "react";
import {
  CircleMarker,
  MapContainer,
  Popup,
  TileLayer,
  Tooltip,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { useIncidents, useRobots } from "@/hooks/useReverb";
import { useOperationsStore } from "@/store/operationsStore";
import type { LatLng } from "@/types/operations";

const MOMBASA: LatLng = { lat: -4.0435, lng: 39.6682 };

function FitBounds({
  points,
}: {
  points: Array<{ lat: number; lng: number; key: string }>;
}) {
  const map = useMap();
  const signature = points.map((p) => p.key).sort().join("|");

  useEffect(() => {
    if (points.length === 0) {
      map.setView([MOMBASA.lat, MOMBASA.lng], 13);
      return;
    }
    if (points.length === 1) {
      map.setView([points[0].lat, points[0].lng], 15);
      return;
    }
    const bounds = points.map((p) => [p.lat, p.lng] as [number, number]);
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 16 });
    // Refit only when the set of markers changes, not on every GPS tick
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, signature]);

  return null;
}

export function LiveMapInner() {
  const robots = useRobots();
  const incidents = useIncidents({ activeOnly: true });
  const selectedRobotId = useOperationsStore((s) => s.selectedRobotId);
  const telemetryByRobotId = useOperationsStore((s) => s.telemetryByRobotId);
  const setSelectedRobotId = useOperationsStore((s) => s.setSelectedRobotId);

  const robotPoints = useMemo(
    () =>
      robots
        .map((robot) => {
          const location =
            telemetryByRobotId[robot.id]?.location ?? robot.location;
          if (!location) return null;
          return { robot, location };
        })
        .filter((item): item is NonNullable<typeof item> => item != null),
    [robots, telemetryByRobotId]
  );

  const incidentPoints = useMemo(
    () =>
      incidents
        .filter((incident) => incident.location)
        .map((incident) => ({
          incident,
          location: incident.location!,
        })),
    [incidents]
  );

  const fitPoints = useMemo(
    () => [
      ...robotPoints.map((p) => ({
        ...p.location,
        key: `robot-${p.robot.id}`,
      })),
      ...incidentPoints.map((p) => ({
        ...p.location,
        key: `incident-${p.incident.id}`,
      })),
    ],
    [robotPoints, incidentPoints]
  );

  return (
    <div className="card flex h-full min-h-[320px] flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-void-800 px-4 py-3">
        <h2 className="text-sm font-medium text-white">Live map — Mombasa</h2>
        <span className="badge-active inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-flame-400" />
          LIVE
        </span>
      </div>

      <div className="relative min-h-[280px] flex-1 bg-void-950">
        <MapContainer
          center={[MOMBASA.lat, MOMBASA.lng]}
          zoom={13}
          className="h-full min-h-[280px] w-full bg-void-950"
          zoomControl={false}
          attributionControl={false}
        >
          <TileLayer
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
          />
          <FitBounds points={fitPoints} />

          {incidentPoints.flatMap(({ incident, location }) => [
            <CircleMarker
              key={`incident-pulse-${incident.id}`}
              center={[location.lat, location.lng]}
              radius={18}
              pathOptions={{
                color: "#ef4444",
                fillColor: "#ef4444",
                fillOpacity: 0.15,
                weight: 1,
                className: "incident-pulse-ring",
              }}
            />,
            <CircleMarker
              key={`incident-${incident.id}`}
              center={[location.lat, location.lng]}
              radius={10}
              pathOptions={{
                color: "#ef4444",
                fillColor: "#ef4444",
                fillOpacity: 0.9,
                weight: 2,
                className: "incident-fire-marker",
              }}
            >
              <Tooltip direction="top" offset={[0, -8]} opacity={1}>
                <span className="text-xs font-medium">Incident</span>
              </Tooltip>
              <Popup>
                <div className="text-xs">
                  <p className="font-medium">Incident #{incident.id}</p>
                  <p>{incident.severity.label}</p>
                </div>
              </Popup>
            </CircleMarker>,
          ])}

          {robotPoints.map(({ robot, location }) => {
            const selected = robot.id === selectedRobotId;
            return (
              <CircleMarker
                key={`robot-${robot.id}`}
                center={[location.lat, location.lng]}
                radius={selected ? 9 : 7}
                pathOptions={{
                  color: selected ? "#fb923c" : "#f97316",
                  fillColor: selected ? "#fdba74" : "#f97316",
                  fillOpacity: 0.95,
                  weight: selected ? 3 : 2,
                }}
                eventHandlers={{
                  click: () => setSelectedRobotId(robot.id),
                }}
              >
                <Tooltip direction="top" offset={[0, -8]} opacity={1} permanent={selected}>
                  <span className="text-xs font-medium">{robot.serial_number}</span>
                </Tooltip>
              </CircleMarker>
            );
          })}
        </MapContainer>

        {fitPoints.length === 0 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-void-950/40">
            <p className="text-sm text-void-400">
              Waiting for GPS telemetry…
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
