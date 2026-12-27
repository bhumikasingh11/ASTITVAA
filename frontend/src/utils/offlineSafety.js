/**
 * Offline caching & SOS SMS helpers (localStorage only, never public).
 */
const PACK_KEY = "astitva_offline_help_pack_v1";
const LOC_PREFIX = "astitva_last_known_location_v1";
const LOCAL_CONTACTS_PREFIX = "astitva_local_sos_contacts_v1";
const DIRECTORY_CACHE_KEY = "astitva_offline_directory_v1";

export function isAllowedOfficialSourceUrl(value) {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase().replace(/\.$/, "");
    return (
      url.protocol === "https:" &&
      (
        host === "gov.in" ||
        host.endsWith(".gov.in") ||
        host === "nic.in" ||
        host.endsWith(".nic.in") ||
        host === "dslsa.org"
      )
    );
  } catch {
    return false;
  }
}

export function isVerifiedOfficialResource(resource) {
  const checkedDate = resource?.last_verified_date;
  const parsedDate = new Date(`${checkedDate || ""}T00:00:00.000Z`);
  const hasLatitude = resource?.latitude !== null && resource?.latitude !== undefined;
  const hasLongitude = resource?.longitude !== null && resource?.longitude !== undefined;
  const coordinatesAreSupported =
    hasLatitude === hasLongitude &&
    (!hasLatitude || ["official_published", "verified_address_derived"].includes(resource.coordinate_source));
  return Boolean(
    resource?.is_verified &&
    resource.verification_status === "verified" &&
    /^\d{4}-\d{2}-\d{2}$/.test(checkedDate || "") &&
    !Number.isNaN(parsedDate.getTime()) &&
    parsedDate.toISOString().slice(0, 10) === checkedDate &&
    checkedDate <= new Date().toISOString().slice(0, 10) &&
    resource.source_name &&
    resource.verification_note &&
    coordinatesAreSupported &&
    isAllowedOfficialSourceUrl(resource.official_source_url)
  );
}

export const FALLBACK_OFFICIAL_HELPLINES = [
  {
    id: "static-112",
    name: "Emergency Response Support System (ERSS)",
    category: "emergency",
    contact_phone: "112",
    description: "National Emergency Response Support System.",
    official_source_url: "https://112.gov.in/",
    source_name: "Emergency Response Support System, Government of India",
    is_verified: true,
    verification_status: "verified",
    verification_note: "Official ERSS portal page reviewed; published helpline is 112.",
    last_verified_date: "2026-12-27",
  },
];

export function saveOfflineHelpPack(pack) {
  try {
    if (pack?.policy_version !== "verified-directory-v2") return false;
    localStorage.setItem(PACK_KEY, JSON.stringify({ ...pack, cached_at: new Date().toISOString() }));
    return true;
  } catch {
    return false;
  }
}

export function loadOfflineHelpPack() {
  try {
    const raw = localStorage.getItem(PACK_KEY);
    if (raw) {
      const cached = JSON.parse(raw);
      if (cached.policy_version === "verified-directory-v2") {
        cached.cached_resources = (cached.cached_resources || []).filter(
          isVerifiedOfficialResource
        );
        return cached;
      }
    }
  } catch {
    // ignore parse errors
  }
  return {
    cached_resources: FALLBACK_OFFICIAL_HELPLINES,
    safety_steps_en: [
      "Move to a safer, well-lit place near someone you trust.",
      "Call 112 immediately in physical danger.",
      "Use only contact numbers listed by a verified official source.",
      "Send your prepared SMS to a trusted contact if cellular signal is available.",
    ],
    safety_steps_hi: [
      "किसी सुरक्षित जगह या भरोसेमंद व्यक्ति के पास जाएँ।",
      "तुरंत खतरा होने पर 112 पर कॉल करें।",
      "केवल सत्यापित आधिकारिक स्रोत पर दिए गए नंबर का उपयोग करें।",
      "नेटवर्क होने पर अपने भरोसेमंद संपर्क को तैयार SMS भेजें।",
    ],
    cached_at: null,
  };
}

export function saveLastKnownLocation(lat, lng, accuracy = null) {
  return saveScopedLastKnownLocation(lat, lng, accuracy, "guest");
}

export function saveScopedLastKnownLocation(lat, lng, accuracy, scope = "guest") {
  const payload = { lat, lng, accuracy, timestamp: new Date().toISOString() };
  try {
    localStorage.setItem(`${LOC_PREFIX}:${encodeURIComponent(scope)}`, JSON.stringify(payload));
    return { ...payload, savedToDevice: true };
  } catch {
    return { ...payload, savedToDevice: false };
  }
}

export function requestDeviceLocation(geolocation, options = {}) {
  if (!geolocation?.getCurrentPosition) {
    return Promise.reject(new Error("Geolocation is not supported on this device."));
  }
  return new Promise((resolve, reject) => {
    geolocation.getCurrentPosition(
      (position) => resolve({
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        accuracy: position.coords.accuracy,
      }),
      reject,
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 120000, ...options }
    );
  });
}

export function loadLastKnownLocation(scope = "guest") {
  try {
    const raw = localStorage.getItem(`${LOC_PREFIX}:${encodeURIComponent(scope)}`);
    if (!raw) return null;
    const location = JSON.parse(raw);
    if (
      !Number.isFinite(location?.lat) ||
      location.lat < -90 ||
      location.lat > 90 ||
      !Number.isFinite(location?.lng) ||
      location.lng < -180 ||
      location.lng > 180 ||
      !Number.isFinite(Date.parse(location.timestamp))
    ) {
      return null;
    }
    return {
      lat: location.lat,
      lng: location.lng,
      accuracy: Number.isFinite(location.accuracy) ? location.accuracy : null,
      timestamp: location.timestamp,
    };
  } catch {
    return null;
  }
}

function contactsKey(scope) {
  return `${LOCAL_CONTACTS_PREFIX}:${encodeURIComponent(scope || "guest")}`;
}

export function loadLocalSosContacts(scope = "guest") {
  try {
    const raw = localStorage.getItem(contactsKey(scope));
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveLocalSosContacts(list, scope = "guest") {
  try {
    localStorage.setItem(contactsKey(scope), JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

function directoryQueryKey(params = {}) {
  return JSON.stringify(
    Object.fromEntries(
      Object.entries(params)
        .filter(([key, value]) => value !== undefined && value !== null && key !== "lat" && key !== "lng")
        .sort(([a], [b]) => a.localeCompare(b))
    )
  );
}

export function saveCachedHelpDirectory(params, resources) {
  try {
    localStorage.setItem(
      DIRECTORY_CACHE_KEY,
      JSON.stringify({
        query: directoryQueryKey(params),
        resources,
        cached_at: new Date().toISOString(),
      })
    );
    return true;
  } catch {
    return false;
  }
}

export function loadCachedHelpDirectory(params) {
  try {
    const raw = localStorage.getItem(DIRECTORY_CACHE_KEY);
    if (!raw) return null;
    const cached = JSON.parse(raw);
    return cached.query === directoryQueryKey(params) ? cached : null;
  } catch {
    return null;
  }
}

export function isValidEmergencyPhone(phone) {
  const cleaned = String(phone || "").trim();
  if (!/^[\d+\-\s()]{3,30}$/.test(cleaned)) return false;
  const digits = cleaned.replace(/\D/g, "");
  return digits.length >= 3 && digits.length <= 15;
}

export function buildEmergencySmsMessage({ customNote = "", location = null }) {
  const note = customNote.trim() || "I need emergency help urgently. Please contact me or check on me.";
  if (location && typeof location.lat === "number" && typeof location.lng === "number") {
    const lat = location.lat.toFixed(5);
    const lng = location.lng.toFixed(5);
    const ts = location.timestamp ? new Date(location.timestamp).toLocaleString() : "unknown time";
    return `EMERGENCY SOS: ${note}\nLocation: https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}\nCoords: ${lat},${lng} (${ts})`;
  }
  return `EMERGENCY SOS: ${note}\nLocation: Unavailable (permission denied or GPS off).`;
}

export function buildSmsUri(phone, body) {
  const cleanPhone = String(phone || "").replace(/[^\d+]/g, "");
  return `sms:${cleanPhone}?body=${encodeURIComponent(body || "")}`;
}

export function buildDirectionsUrl(lat, lng, address = "") {
  if (typeof lat === "number" && typeof lng === "number") {
    return `https://www.openstreetmap.org/directions?to=${lat},${lng}`;
  }
  if (address) {
    return `https://www.openstreetmap.org/search?query=${encodeURIComponent(address)}`;
  }
  return null;
}
