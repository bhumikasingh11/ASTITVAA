"""
Supplementary OpenStreetMap / Overpass API discovery service.

STRICT VERIFICATION POLICY:
- Results from OpenStreetMap are NEVER marked as verified government resources.
- Every result is explicitly flagged `is_verified: False` and `source_type: "external_osm"`.
- Protected by per-area TTL cache and a minimum request cooldown to respect Overpass limits.
- Zero Google Maps billing dependency.
"""
import logging
import math
import threading
import time
from typing import Dict, List, Tuple

import requests

logger = logging.getLogger("astitva.overpass")

OVERPASS_URL = "https://overpass-api.de/api/interpreter"
CACHE_TTL_SECONDS = 900  # 15 minutes
MIN_COOLDOWN_SECONDS = 2.0

_lock = threading.Lock()
_cache: Dict[str, Tuple[float, List[dict]]] = {}
_last_call_ts = 0.0

OSM_CATEGORY_TAGS = {
    "police": '["amenity"="police"]',
    "hospital": '["amenity"="hospital"]',
    "courthouse": '["amenity"="courthouse"]',
    "social_facility": '["amenity"="social_facility"]',
    "government": '["office"="government"]',
}


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return round(2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a)), 2)


def clear_overpass_cache() -> None:
    with _lock:
        _cache.clear()


def find_nearby_osm_places(lat: float, lng: float, place_type: str = "police", radius_m: int = 5000) -> dict:
    """Query Overpass API for supplementary nearby places. Always unverified."""
    safe_type = place_type if place_type in OSM_CATEGORY_TAGS else "police"
    safe_radius = max(500, min(int(radius_m), 15000))
    # Round coordinates to ~1km grid for cache reuse
    ck = f"{round(lat, 2)}|{round(lng, 2)}|{safe_type}|{safe_radius}"

    now = time.time()
    with _lock:
        cached = _cache.get(ck)
        if cached and now - cached[0] < CACHE_TTL_SECONDS:
            return {
                "places": cached[1],
                "cached": True,
                "fallback": False,
                "source_notice": "External OpenStreetMap results — NOT verified government resources. Confirm phone & hours officially.",
                "error": None,
            }

    global _last_call_ts
    with _lock:
        if now - _last_call_ts < MIN_COOLDOWN_SECONDS:
            return {
                "places": [],
                "cached": False,
                "fallback": True,
                "source_notice": "External OpenStreetMap lookup rate-limited briefly. Please retry in a moment.",
                "error": "rate_limited",
            }
        _last_call_ts = now

    tag = OSM_CATEGORY_TAGS[safe_type]
    query = f"[out:json][timeout:10];(node{tag}(around:{safe_radius},{lat},{lng});way{tag}(around:{safe_radius},{lat},{lng}););out center 15;"

    try:
        resp = requests.post(
            OVERPASS_URL,
            data={"data": query},
            headers={"User-Agent": "AstitvaWorkerSupport/2.0 (official-directory-supplement)"},
            timeout=12,
        )
        resp.raise_for_status()
        elements = resp.json().get("elements", [])
        places: List[dict] = []
        for el in elements:
            tags = el.get("tags") or {}
            name = tags.get("name")
            if not name:
                continue
            p_lat = el.get("lat") if el.get("lat") is not None else (el.get("center") or {}).get("lat")
            p_lng = el.get("lon") if el.get("lon") is not None else (el.get("center") or {}).get("lon")
            if p_lat is None or p_lng is None:
                continue
            addr_parts = [tags.get("addr:street"), tags.get("addr:suburb"), tags.get("addr:city"), tags.get("addr:state")]
            address = ", ".join(p for p in addr_parts if p) or None
            places.append({
                "id": f"osm-{el.get('type', 'n')}-{el.get('id')}",
                "name": name,
                "place_type": safe_type,
                "address": address,
                "phone": tags.get("phone") or tags.get("contact:phone") or None,
                "opening_hours": tags.get("opening_hours") or None,
                "latitude": float(p_lat),
                "longitude": float(p_lng),
                "distance_km": haversine_km(lat, lng, float(p_lat), float(p_lng)),
                "is_verified": False,
                "verification_status": "unverified",
                "source_type": "external_osm",
                "source_label": "OpenStreetMap (Unverified External Result)",
            })
        places.sort(key=lambda x: x["distance_km"])

        with _lock:
            _cache[ck] = (time.time(), places)
            if len(_cache) > 128:
                oldest = min(_cache, key=lambda k: _cache[k][0])
                _cache.pop(oldest, None)

        return {
            "places": places,
            "cached": False,
            "fallback": False,
            "source_notice": "External OpenStreetMap results — NOT verified government resources. Confirm phone & hours officially.",
            "error": None,
        }
    except Exception as exc:
        logger.warning("Overpass lookup failed: %s", type(exc).__name__)
        return {
            "places": [],
            "cached": False,
            "fallback": True,
            "source_notice": "Live OpenStreetMap lookup is unavailable right now. Use the verified Astitva directory or call 112 in an emergency.",
            "error": type(exc).__name__,
        }
