"""
Nearby help service using Google Places API (Nearby/Text Search).
Never fabricates results - if the API key is missing or the call fails,
returns an empty list with a clear fallback message instead of pretending to have data.
"""
import requests
from typing import Optional, List
from app.config import settings

PLACES_TEXT_SEARCH_URL = "https://maps.googleapis.com/maps/api/place/textsearch/json"

CATEGORY_QUERY_MAP = {
    "Legal Assistance": "legal aid clinic OR legal assistance",
    "Government Office": "government labor office OR district collector office",
    "Worker Support": "worker welfare organization OR labor union office",
    "Medical Help": "hospital OR clinic",
    "Other Relevant Support": "ngo OR community support center",
}


def is_maps_configured() -> bool:
    return bool(settings.GOOGLE_MAPS_API_KEY)


def find_nearby_services(category: str, latitude: Optional[float], longitude: Optional[float], city: Optional[str]) -> dict:
    if not is_maps_configured():
        return {
            "services": [],
            "fallback": True,
            "message": "Location services are not configured in this environment. Please search for local support directly.",
        }

    query = CATEGORY_QUERY_MAP.get(category, category or "worker support")
    if city:
        query = f"{query} near {city}"

    params = {"query": query, "key": settings.GOOGLE_MAPS_API_KEY}
    if latitude is not None and longitude is not None:
        params["location"] = f"{latitude},{longitude}"
        params["radius"] = 15000

    try:
        resp = requests.get(PLACES_TEXT_SEARCH_URL, params=params, timeout=10)
        resp.raise_for_status()
        data = resp.json()
        results = data.get("results", [])[:10]
        services: List[dict] = []
        for r in results:
            loc = r.get("geometry", {}).get("location", {})
            services.append(
                {
                    "name": r.get("name"),
                    "category": category,
                    "address": r.get("formatted_address"),
                    "distance_meters": None,
                    "rating": r.get("rating"),
                    "website": None,
                    "phone": None,
                    "directions_url": (
                        f"https://www.google.com/maps/dir/?api=1&destination={loc.get('lat')},{loc.get('lng')}"
                        if loc
                        else None
                    ),
                }
            )
        return {"services": services, "fallback": False, "message": None}
    except Exception:
        return {
            "services": [],
            "fallback": True,
            "message": "We could not reach location services right now. Please try again shortly.",
        }
