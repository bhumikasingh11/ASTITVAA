import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  getHelpCoverage,
  getHelpMeta,
  searchHelpResources,
  searchNearbyOsm,
} from "../services/astitvaService";
import { getErrorMessage } from "../services/api";
import {
  buildDirectionsUrl,
  isVerifiedOfficialResource,
  loadLastKnownLocation,
  loadCachedHelpDirectory,
  requestDeviceLocation,
  saveCachedHelpDirectory,
  saveScopedLastKnownLocation,
} from "../utils/offlineSafety";
import NearbyMap from "../components/NearbyMap";
import LoadingState from "../components/LoadingState";
import ErrorBanner from "../components/ErrorBanner";
import EmptyState from "../components/EmptyState";

const OSM_TYPES = [
  { id: "police", label: "Police / पुलिस" },
  { id: "hospital", label: "Hospital / अस्पताल" },
  { id: "courthouse", label: "Court / न्यायालय" },
  { id: "government", label: "Govt Office / सरकारी कार्यालय" },
  { id: "social_facility", label: "Shelter / आश्रय" },
];

export default function FindHelp() {
  const { isAuthenticated, user } = useAuth();
  const unresolvedScopeRef = useRef(`unresolved-${Math.random().toString(36).slice(2)}`);
  const locationScope = isAuthenticated
    ? user?.id
      ? `account-${user.id}`
      : unresolvedScopeRef.current
    : "guest";
  const [meta, setMeta] = useState({
    categories: [],
    problem_shortcuts: [],
    states: [],
    total_verified: 0,
    total_with_coordinates: 0,
    verified_districts_by_state: {},
    verified_localities_by_state_district: {},
  });
  const [coverage, setCoverage] = useState(null);
  const [showCoverage, setShowCoverage] = useState(false);

  const [scopedResources, setScopedResources] = useState({ scope: locationScope, value: [] });
  const resources = scopedResources.scope === locationScope ? scopedResources.value : [];
  const setResources = useCallback(
    (value) => setScopedResources({ scope: locationScope, value }),
    [locationScope]
  );
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [stateFilter, setStateFilter] = useState("");
  const [districtFilter, setDistrictFilter] = useState("");
  const [localityFilter, setLocalityFilter] = useState("");
  const [verifiedOnly, setVerifiedOnly] = useState(true);
  const [mode, setMode] = useState("all"); // "all" | "nearby"

  const [scopedLocation, setScopedLocation] = useState(() => ({
    scope: locationScope,
    location: loadLastKnownLocation(locationScope),
  }));
  const userLocation = scopedLocation.scope === locationScope ? scopedLocation.location : null;
  const [locLoading, setLocLoading] = useState(false);
  const [locNotice, setLocNotice] = useState("");

  const [osmType, setOsmType] = useState("police");
  const [scopedOsmPlaces, setScopedOsmPlaces] = useState({ scope: locationScope, value: [] });
  const osmPlaces = scopedOsmPlaces.scope === locationScope ? scopedOsmPlaces.value : [];
  const setOsmPlaces = useCallback(
    (value) => setScopedOsmPlaces({ scope: locationScope, value }),
    [locationScope]
  );
  const [osmNotice, setOsmNotice] = useState("");
  const [osmLoading, setOsmLoading] = useState(false);

  const [offlineFallbackUsed, setOfflineFallbackUsed] = useState(false);
  const [cachedAt, setCachedAt] = useState("");
  const [cacheNotice, setCacheNotice] = useState("");
  const [metaError, setMetaError] = useState("");
  const [coverageError, setCoverageError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const requestIdRef = useRef(0);
  const osmRequestIdRef = useRef(0);
  const currentLocationScopeRef = useRef(locationScope);
  if (currentLocationScopeRef.current !== locationScope) {
    currentLocationScopeRef.current = locationScope;
    requestIdRef.current += 1;
    osmRequestIdRef.current += 1;
  }

  const loadMetaAndCoverage = useCallback(() => {
    setMetaError("");
    setCoverageError("");
    getHelpMeta()
      .then((data) => setMeta(data))
      .catch((e) => setMetaError(getErrorMessage(e, "Could not load directory filters.")));
    getHelpCoverage()
      .then((data) => setCoverage(data))
      .catch((e) => setCoverageError(getErrorMessage(e, "Could not load coverage information.")));
  }, []);

  useEffect(() => {
    loadMetaAndCoverage();
  }, [loadMetaAndCoverage]);

  useEffect(() => {
    setScopedLocation({ scope: locationScope, location: loadLastKnownLocation(locationScope) });
    setScopedOsmPlaces({ scope: locationScope, value: [] });
    setOsmNotice("");
    setOsmLoading(false);
  }, [locationScope]);

  const load = useCallback(() => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setError("");
    setOfflineFallbackUsed(false);
    setCachedAt("");
    setCacheNotice("");

    const params = {
      q: q.trim() || undefined,
      category: category || undefined,
      state: stateFilter || undefined,
      district: districtFilter.trim() || undefined,
      locality: localityFilter.trim() || undefined,
      verified_only: verifiedOnly,
      include_national: mode === "all" || !stateFilter,
      max_distance_km: mode === "nearby" ? 50 : undefined,
    };
    if (userLocation) {
      params.lat = userLocation.lat;
      params.lng = userLocation.lng;
    }

    searchHelpResources(params)
      .then((rows) => {
        if (requestId !== requestIdRef.current) return;
        setResources(rows);
        if (!userLocation && !saveCachedHelpDirectory(params, rows)) {
          setCacheNotice("Results are available now, but could not be saved for offline use on this device.");
        }
      })
      .catch((e) => {
        if (requestId !== requestIdRef.current) return;
        const cached = !userLocation ? loadCachedHelpDirectory(params) : null;
        if (cached && Array.isArray(cached.resources)) {
          setResources(cached.resources);
          setCachedAt(cached.cached_at || "");
          setOfflineFallbackUsed(true);
        } else {
          setResources([]);
          setError(getErrorMessage(e, "Could not load support directory."));
        }
      })
      .finally(() => {
        if (requestId === requestIdRef.current) setLoading(false);
      });
  }, [
    q,
    category,
    stateFilter,
    districtFilter,
    localityFilter,
    verifiedOnly,
    mode,
    userLocation,
    locationScope,
    setResources,
  ]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const handleUseLocation = () => {
    setLocNotice("");
    setLocLoading(true);
    requestDeviceLocation(navigator.geolocation)
      .then((coords) => {
        const saved = saveScopedLastKnownLocation(coords.lat, coords.lng, coords.accuracy, locationScope);
        setScopedLocation({ scope: locationScope, location: saved });
        setMode("nearby");
        setLocNotice(
          `${saved.savedToDevice ? "Location updated." : "Location is available for this search but could not be saved on this device."} Nearby mode shows records within 50 km when verified coordinates are available; national services remain available.`
        );
        setLocLoading(false);
      })
      .catch((err) => {
        setLocLoading(false);
        setLocNotice(
          err.code === 1
            ? "Location permission denied. Use manual State / District / Locality filters below."
            : err.message || "Could not determine your location. Select your State & District manually."
        );
      });
  };

  const handleNearbyMode = () => {
    if (userLocation) {
      setMode("nearby");
      return;
    }
    handleUseLocation();
  };

  const handleDiscoverOsm = async () => {
    if (!userLocation) {
      setOsmNotice("Tap 'Use My Location' first to search nearby places on OpenStreetMap.");
      return;
    }
    const requestId = ++osmRequestIdRef.current;
    setOsmLoading(true);
    setOsmNotice("");
    try {
      const res = await searchNearbyOsm({
        lat: userLocation.lat,
        lng: userLocation.lng,
        place_type: osmType,
        radius_m: 5000,
      });
      if (requestId !== osmRequestIdRef.current) return;
      setOsmPlaces(res.places || []);
      setOsmNotice(res.source_notice || "");
    } catch {
      if (requestId === osmRequestIdRef.current) {
        setOsmNotice("OpenStreetMap nearby discovery is unavailable offline or right now.");
      }
    } finally {
      if (requestId === osmRequestIdRef.current) setOsmLoading(false);
    }
  };

  const applyProblem = (p) => {
    setCategory(p.category);
    setQ(p.query);
  };

  const clearFilters = () => {
    setQ("");
    setCategory("");
    setStateFilter("");
    setDistrictFilter("");
    setLocalityFilter("");
    setMode("all");
  };

  const catLabelMap = Object.fromEntries((meta.categories || []).map((c) => [c.id, `${c.label}`]));

  return (
    <div className="max-w-6xl mx-auto px-5 md:px-8 py-10 space-y-6">
      {/* Header + Emergency SOS CTA */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold text-peach tracking-[0.2em]">VERIFIED INDIA DIRECTORY • सहायता खोजें</p>
          <h1 className="text-3xl md:text-4xl font-extrabold text-offwhite mt-1">Find Help</h1>
          <p className="text-white/55 text-sm mt-1">
            Search official worker support and safety services. Unconfirmed contacts stay hidden until verified.
          </p>
        </div>
        <Link
          to="/sos"
          className="px-5 py-3 rounded-xl2 font-extrabold text-sm bg-sunsetred text-[#1a1213] hover:brightness-110 transition-all shrink-0"
        >
          🚨 Emergency SOS
        </Link>
      </div>

      {/* Offline cached notice */}
      {offlineFallbackUsed && (
        <div className="rounded-xl border border-orange/40 bg-orange/10 px-4 py-3 text-xs text-offwhite">
          <strong>Offline / cached mode:</strong> Showing the last saved directory results for these filters.
          {cachedAt && ` Saved ${new Date(cachedAt).toLocaleString()}.`} Live search and map tiles require internet.
        </div>
      )}
      {metaError && <ErrorBanner message={metaError} onRetry={loadMetaAndCoverage} />}
      {cacheNotice && <p className="text-xs text-orange">{cacheNotice}</p>}

      {/* Search by problem — touch-friendly Hindi & English buttons */}
      {(meta.problem_shortcuts || []).length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-bold text-white/55 uppercase tracking-wider">
            What do you need help with? / आपको किस मदद की ज़रूरत है?
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {meta.problem_shortcuts.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyProblem(p)}
                className="rounded-xl border border-white/10 bg-surface p-3 text-left hover:border-coral/50 transition-colors"
              >
                <p className="text-xs font-bold text-offwhite">{p.label}</p>
                <p className="text-[11px] text-peach/80 mt-0.5">{p.label_hi}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Filters & Location Bar */}
      <div className="card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleUseLocation}
              disabled={locLoading}
              className="btn-primary !px-4 !py-2 text-xs"
            >
              {locLoading ? "Locating..." : "📍 Use My Location / मेरा स्थान"}
            </button>
            <button
              type="button"
              onClick={() => setMode("all")}
              className={`px-4 py-2 rounded-xl text-xs font-bold border ${
                mode === "all" ? "bg-coral/20 border-coral text-peach" : "bg-elevated border-white/10 text-white/65"
              }`}
            >
              All India
            </button>
            <button
              type="button"
              onClick={handleNearbyMode}
              disabled={locLoading}
              className={`px-4 py-2 rounded-xl text-xs font-bold border ${
                mode === "nearby" ? "bg-coral/20 border-coral text-peach" : "bg-elevated border-white/10 text-white/65"
              } disabled:opacity-50`}
            >
              Nearby
            </button>
          </div>
          <button type="button" onClick={clearFilters} className="text-xs text-white/50 hover:text-coral">
            Clear Filters
          </button>
        </div>

        {locNotice && <p className="text-xs text-peach">{locNotice}</p>}

        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search problem, office, helpline..."
            className="input-field text-sm lg:col-span-2"
          />
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field text-sm">
            <option value="">All Categories</option>
            {(meta.categories || []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.label} ({c.count})
              </option>
            ))}
          </select>
          <select
            value={stateFilter}
            onChange={(e) => {
              setStateFilter(e.target.value);
              setDistrictFilter("");
              setLocalityFilter("");
            }}
            className="input-field text-sm"
          >
            <option value="">All 28 States & 8 UTs</option>
            {(meta.states || []).map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <input
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value)}
            list="help-district-options"
            placeholder="District / City"
            className="input-field text-sm"
          />
          <datalist id="help-district-options">
            {(meta.verified_districts_by_state?.[stateFilter] || meta.districts || []).map((district) => (
              <option key={district} value={district} />
            ))}
          </datalist>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-white/55">
          <div className="flex flex-wrap items-center gap-4">
            <input
              value={localityFilter}
              onChange={(e) => setLocalityFilter(e.target.value)}
              list="help-locality-options"
              placeholder="Locality (optional)"
              className="input-field !py-1.5 text-xs w-44"
            />
            <datalist id="help-locality-options">
              {(meta.verified_localities_by_state_district?.[`${stateFilter}|${districtFilter}`] || []).map((locality) => (
                <option key={locality} value={locality} />
              ))}
            </datalist>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => setVerifiedOnly(e.target.checked)}
                className="accent-[#F28B7B]"
              />
              <span>Verified government sources only</span>
            </label>
          </div>
          <button
            type="button"
            onClick={() => setShowCoverage((v) => !v)}
            className="text-coral font-semibold hover:underline"
          >
            {showCoverage ? "Hide" : "View"} 28 States & 8 UTs Coverage
          </button>
        </div>
      </div>

      {/* Honest Coverage Matrix for all 28 States + 8 UTs */}
      {showCoverage && coverage && (
        <div className="card p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-peach uppercase tracking-wider">
              India Verification Coverage ({coverage.total_states} States + {coverage.total_union_territories} UTs)
            </h2>
            <p className="text-xs text-white/60">
              {coverage.states_with_verified_specific_entries} with state-specific official entries •{" "}
              {coverage.states_needing_state_research} national-only (needs research)
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-64 overflow-y-auto pr-1">
            {(coverage.regions || []).map((reg) => (
              <button
                key={reg.name}
                type="button"
                onClick={() => {
                  setStateFilter(reg.name);
                  setShowCoverage(false);
                }}
                className="rounded-lg border border-white/10 bg-elevated/60 p-2 text-left text-[11px] hover:border-coral/40"
              >
                <p className="font-bold text-offwhite truncate">{reg.name}</p>
                <p className={reg.verified_state_records > 0 ? "text-emerald-300" : "text-white/40"}>
                  {reg.verified_state_records > 0
                    ? `${reg.verified_state_records} verified • ${reg.categories_covered ?? 0} categories`
                    : "Coverage unavailable (national portals only)"}
                </p>
                {reg.verified_districts?.length > 0 ? (
                  <p className="text-white/45 truncate">Districts: {reg.verified_districts.join(", ")}</p>
                ) : (
                  <p className="text-white/45">Missing state/district coverage</p>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
      {showCoverage && coverageError && <ErrorBanner message={coverageError} onRetry={loadMetaAndCoverage} />}

      {/* Interactive Leaflet / OpenStreetMap Map */}
      <NearbyMap userLocation={userLocation} verifiedItems={resources} osmItems={osmPlaces} />

      {/* Verified Database Results */}
      {loading && <LoadingState message="Searching verified official directory..." />}
      {!loading && error && <ErrorBanner message={error} onRetry={load} />}
      {!loading && !error && resources.length === 0 && (
        <EmptyState
          title="No verified resources match these filters"
          subtitle="Try changing the search or location filters. Verified records are shown only when an official source and check date are recorded."
        />
      )}

      {!loading && !error && resources.length > 0 && (
        <div className="grid md:grid-cols-2 gap-4">
          {resources.map((r) => {
            const resourceVerified = isVerifiedOfficialResource(r);
            const dirUrl = resourceVerified
              ? buildDirectionsUrl(r.latitude, r.longitude, r.address || "")
              : null;
            return (
              <div key={r.id} className="card p-5 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-coral bg-elevated border border-white/10 rounded-full px-2.5 py-0.5">
                    {catLabelMap[r.category] || r.category.replace("_", " ")}
                  </span>
                  <div className="flex items-center gap-2">
                    {typeof r.distance_km === "number" && (
                      <span className="text-[11px] font-bold text-peach">{r.distance_km.toFixed(1)} km</span>
                    )}
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                        resourceVerified
                          ? "bg-emerald-500/15 text-emerald-300 border-emerald-400/30"
                          : "bg-white/10 text-white/60 border-white/15"
                      }`}
                    >
                      {resourceVerified ? "Verified Official" : "Pending Verification"}
                    </span>
                  </div>
                </div>

                <div>
                  <h3 className="text-base font-extrabold text-offwhite">{r.name}</h3>
                  <p className="text-xs text-white/45 mt-0.5">
                    {r.coverage === "national"
                      ? "All India (Central / National)"
                      : [r.locality, r.district || r.city, r.state].filter(Boolean).join(", ")}
                  </p>
                  {r.subcategory && <p className="text-xs text-white/45 mt-1">{r.subcategory}</p>}
                </div>

                <p className="text-sm text-white/75 leading-relaxed flex-1">{r.description}</p>
                {r.source_name && <p className="text-xs text-white/45">Source authority: {r.source_name}</p>}
                {r.verification_note && <p className="text-xs text-white/45">{r.verification_note}</p>}

                {resourceVerified && (r.address || r.opening_hours) && (
                  <div className="text-xs text-white/50 space-y-0.5">
                    {r.address && <p>Address: {r.address}</p>}
                    {r.opening_hours && <p>Hours: {r.opening_hours}</p>}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/5 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    {resourceVerified && r.contact_phone && (
                      <a href={`tel:${r.contact_phone}`} className="btn-primary !px-3.5 !py-1.5 text-xs">
                        Call {r.contact_phone}
                      </a>
                    )}
                    {dirUrl && (
                      <a href={dirUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary !px-3 !py-1.5 text-xs">
                        Directions
                      </a>
                    )}
                    <a
                      href={r.official_source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-coral hover:text-peach px-1"
                    >
                      {resourceVerified ? "Official Source →" : "Listed Source (pending review) →"}
                    </a>
                  </div>
                  <span className="text-white/35">
                    {r.last_verified_date ? `Checked: ${r.last_verified_date}` : "Not yet verified"}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Supplementary OpenStreetMap Discovery (EXPLICITLY UNVERIFIED) */}
      <div className="card p-5 space-y-4 border-amber-400/20">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-amber-300 uppercase tracking-wider">
              Supplementary Nearby Places (OpenStreetMap — Unverified)
            </p>
            <p className="text-xs text-white/50 mt-0.5">
              These external map results are NOT government-verified resources. Always confirm contacts officially.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={osmType}
              onChange={(e) => setOsmType(e.target.value)}
              className="input-field !py-2 text-xs w-44"
            >
              {OSM_TYPES.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
            </select>
            <button
              type="button"
              onClick={handleDiscoverOsm}
              disabled={osmLoading}
              className="btn-secondary !px-4 !py-2 text-xs"
            >
              {osmLoading ? "Searching..." : "Discover Nearby"}
            </button>
          </div>
        </div>

        {osmNotice && <p className="text-xs text-amber-200/90">{osmNotice}</p>}

        {osmPlaces.length > 0 && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {osmPlaces.map((p) => (
              <div key={p.id} className="rounded-xl border border-amber-400/25 bg-elevated/60 p-3.5 text-xs space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold text-amber-300 border border-amber-400/30 rounded-full px-2 py-0.5">
                    Unverified External Map
                  </span>
                  <span className="text-white/50">{p.distance_km} km</span>
                </div>
                <p className="font-bold text-offwhite">{p.name}</p>
                {p.address && <p className="text-white/55">{p.address}</p>}
                <div className="flex flex-wrap gap-3 pt-1">
                  {p.phone && <a href={`tel:${p.phone}`} className="text-peach font-bold">Call {p.phone}</a>}
                  <a
                    href={buildDirectionsUrl(p.latitude, p.longitude, p.address || "")}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-coral font-semibold"
                  >
                    Directions →
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
