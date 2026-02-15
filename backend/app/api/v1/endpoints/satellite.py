"""Satellite Imagery Endpoints"""
from fastapi import APIRouter, Depends
from app.database import get_db
from sqlalchemy.ext.asyncio import AsyncSession

router = APIRouter()

@router.post("/fetch")
async def fetch_satellite_imagery(
    bbox: list[float],
    date_range: list[str],
    satellites: list[str] = ["sentinel-2"],
    db: AsyncSession = Depends(get_db)
):
    """Fetch satellite imagery from Sentinel Hub"""
    return {
        "status": "fetching",
        "satellites": satellites,
        "bbox": bbox
    }

@router.get("/timeseries/{parcel_id}")
async def get_timeseries(
    parcel_id: str,
    metrics: str = "ndvi,ndbi",
    db: AsyncSession = Depends(get_db)
):
    """Get time series satellite data for a parcel"""
    return {
        "parcel_id": parcel_id,
        "metrics": metrics.split(","),
        "data": []
    }
