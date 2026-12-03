import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { isCapacityAlert, sensorState, type State } from "../domain";
import { Icon } from "./ui";
export function FacilityMap({
  state,
  ids,
  selected,
  onSelect,
  now,
}: {
  state: State;
  ids: string[];
  selected: string;
  onSelect: (id: string) => void;
  now: number;
}) {
  const ref = useRef<HTMLDivElement>(null),
    map = useRef<L.Map | null>(null),
    markers = useRef<L.Marker[]>([]),
    [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const m = L.map(ref.current, {
      zoomControl: false,
      scrollWheelZoom: false,
    }).setView([-7.976, 112.637], 12);
    map.current = m;
    L.control.zoom({ position: "bottomright" }).addTo(m);
    const tiles = L.tileLayer(
      "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 18,
      },
    );
    tiles.on("tileerror", () => setFailed(true));
    tiles.addTo(m);
    const ro = new ResizeObserver(() => m.invalidateSize());
    ro.observe(ref.current);
    return () => {
      ro.disconnect();
      m.remove();
      map.current = null;
    };
  }, []);
  useEffect(() => {
    if (!map.current) return;
    const m = map.current;
    markers.current.forEach((marker) => marker.remove());
    markers.current = state.facilities
      .filter((f) => ids.includes(f.id))
      .map((f) => {
        const rs = state.readings.filter((r) => r.facilityId === f.id),
          stale = rs.some(
            (r) => sensorState(r, now, state.config.interval).stale,
          ),
          alert = rs.some((r) => isCapacityAlert(r, state.config.threshold));
        const tone = stale ? "gray" : alert ? "amber" : "green";
        const marker = L.marker([f.lat, f.lng], {
          icon: L.divIcon({
            className: "custom-marker",
            html: `<span class="map-marker ${tone} ${selected === f.id ? "selected" : ""}">${f.id.slice(1)}</span>`,
            iconSize: [36, 36],
            iconAnchor: [18, 18],
          }),
          title: f.name,
          keyboard: true,
        }).addTo(m);
        marker.on("click", () => onSelect(f.id));
        marker.bindTooltip(f.name + " · lokasi simulasi", {
          direction: "top",
          offset: [0, -20],
        });
        return marker;
      });
  }, [state, ids.join(","), selected, now, onSelect]);
  return (
    <div className="map-wrap">
      <div
        ref={ref}
        className="facility-map"
        aria-label="Peta enam lokasi fasilitas simulasi"
      />
      <div className="map-note">
        <Icon name="pin" size={16} />
        Titik lokasi simulasi, bukan lokasi pilot resmi
      </div>
      {failed && (
        <p className="tile-error">
          Sebagian peta gagal dimuat. Gunakan daftar fasilitas di bawah.
        </p>
      )}
      <div className="map-legend">
        <span>
          <i className="key green" />
          Normal
        </span>
        <span>
          <i className="key amber" />
          Perlu ditangani
        </span>
        <span>
          <i className="key gray" />
          Data usang
        </span>
      </div>
    </div>
  );
}
