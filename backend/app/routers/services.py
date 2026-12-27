from typing import Optional
from fastapi import APIRouter, Query
from app.schemas.misc import NearbyServicesResponse
from app.services.maps_service import find_nearby_services

router = APIRouter(prefix="/api/services", tags=["services"])


@router.get("/nearby", response_model=NearbyServicesResponse)
def nearby(
    category: str = Query(..., description="Legal Assistance, Government Office, Worker Support, Medical Help, Other Relevant Support"),
    lat: Optional[float] = Query(None),
    lng: Optional[float] = Query(None),
    city: Optional[str] = Query(None),
):
    result = find_nearby_services(category, lat, lng, city)
    return NearbyServicesResponse(**result)
