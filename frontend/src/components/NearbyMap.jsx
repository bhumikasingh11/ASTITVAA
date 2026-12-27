import { useEffect, useRef, useState } from "react";
import { buildDirectionsUrl } from "../utils/offlineSafety";
import { getVerifiedMapResources } from "../utils/helpMap";

const LEAFLET_CSS = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
const LEAFLET_JS = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";

function loadLeaflet() {
  return new Promise((resolve, reject) => {
    if (window.L) {
      resolve(window.L);
      return;
    }
    if (!document.querySelector(`link[href="${LEAFLET_CSS}"]`)) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = LEAFLET_CSS;
      document.head.appendChild(link);
    }
    const existing = document.querySelector(`script[src="${LEAFLET_JS}"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve(window.L));
      existing.addEventListener("error", () => reject(new Error("Leaflet failed to load")));
      return;
    }
    const script = document.createElement("script");
    script.src = LEAFLET_JS;
    script.async = true;
    script.onload = () => (window.L ? resolve(window.L) : reject(new Error("Leaflet unavailable")));
    script.onerror = () => reject(new Error("Map unavailable offline"));
    document.head.appendChild(script);
  });
}

function createPopupContent({ name, label, phone, directions }) {
  const content = document.createElement("div");
  const title = document.createElement("strong");
  title.textContent = name;
  content.appendChild(title);

  const status = document.createElement("div");
  status.textContent = label;
  content.appendChild(status);

  if (phone) {
    const call = document.createElement("a");
    call.href = `tel:${phone}`;
    call.textContent = `Call ${phone}`;
    content.appendChild(call);
  }
  if (directions) {
    const link = document.createElement("a");
    link.href = directions;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Directions";
    content.appendChild(link);
  }
  return content;
}

export default function NearbyMap({ userLocation, verifiedItems = [], osmItems = [] }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const [mapError, setMapError] = useState("");

  const plottedVerified = getVerifiedMapResources(verifiedItems);
  const plottedOsm = osmItems.filter(
    (r) => typeof r.latitude === "number" && typeof r.longitude === "number"
  );
  const hasAnything = !!userLocation || plottedVerified.length > 0 || plottedOsm.length > 0;
  const mapDataKey = JSON.stringify([
    userLocation?.lat,
    userLocation?.lng,
    plottedVerified.map((r) => [r.id, r.name, r.latitude, r.longitude, r.contact_phone]),
    plottedOsm.map((r) => [r.id, r.name, r.latitude, r.longitude, r.phone]),
  ]);

  useEffect(() => {
    if (!hasAnything || !containerRef.current) return;
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setMapError("Map tiles require an internet connection. Coordinates and call/direction links remain available below.");
      return;
    }

    let cancelled = false;
    loadLeaflet()
      .then((L) => {
        if (cancelled || !containerRef.current) return;
        setMapError("");

        const center = userLocation
          ? [userLocation.lat, userLocation.lng]
          : plottedVerified[0]
          ? [plottedVerified[0].latitude, plottedVerified[0].longitude]
          : [plottedOsm[0].latitude, plottedOsm[0].longitude];

        if (mapRef.current) {
          mapRef.current.remove();
          mapRef.current = null;
        }

        const map = L.map(containerRef.current, { scrollWheelZoom: false }).setView(center, userLocation ? 13 : 5);
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: "&copy; OpenStreetMap contributors",
          maxZoom: 18,
        }).addTo(map);

        if (userLocation) {
          L.circleMarker([userLocation.lat, userLocation.lng], {
            radius: 8,
            color: "#F28B7B",
            fillColor: "#E86A6A",
            fillOpacity: 0.9,
          })
            .addTo(map)
            .bindPopup(createPopupContent({ name: "Your Location", label: "Device location" }));
        }

        plottedVerified.forEach((r) => {
          const dir = buildDirectionsUrl(r.latitude, r.longitude, r.address || "");
          L.circleMarker([r.latitude, r.longitude], {
            radius: 7,
            color: "#10b981",
            fillColor: "#34d399",
            fillOpacity: 0.9,
          })
            .addTo(map)
            .bindPopup(createPopupContent({
              name: r.name,
              label: "Verified official resource",
              phone: r.contact_phone,
              directions: dir,
            }));
        });

        plottedOsm.forEach((r) => {
          const dir = buildDirectionsUrl(r.latitude, r.longitude, r.address || "");
          L.circleMarker([r.latitude, r.longitude], {
            radius: 6,
            color: "#f59e0b",
            fillColor: "#fbbf24",
            fillOpacity: 0.8,
            dashArray: "4 2",
          })
            .addTo(map)
            .bindPopup(createPopupContent({
              name: r.name,
              label: "OpenStreetMap result — unverified",
              phone: r.phone,
              directions: dir,
            }));
        });

        mapRef.current = map;
      })
      .catch(() => {
        if (!cancelled) {
          setMapError("Interactive map could not load (offline or blocked). You can still use the directory list below.");
        }
      });

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [mapDataKey]);

  if (!hasAnything) {
    return (
      <div className="card p-4 text-xs text-white/50">
        Allow location access or discover nearby OpenStreetMap places to view markers on the map.
        Verified government portals without published street coordinates remain listed below.
      </div>
    );
  }

  return (
    <div className="card p-3 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-white/60">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-coral inline-block" /> You
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" /> Verified Official ({plottedVerified.length})
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" /> OSM Unverified ({plottedOsm.length})
          </span>
        </div>
        <span>Tiles: OpenStreetMap</span>
      </div>

      {mapError ? (
        <div className="rounded-xl border border-orange/30 bg-orange/10 p-4 text-xs text-white/80">
          {mapError}
        </div>
      ) : (
        <div ref={containerRef} className="w-full h-72 rounded-xl overflow-hidden bg-elevated z-0" />
      )}
    </div>
  );
}
