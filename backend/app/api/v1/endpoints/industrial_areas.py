"""
Industrial Areas from CSV - Geospatial data for map visualization.
Reads data/csidc_industrial_areas_chhattisgarh.csv (WGS84: id, location_name, centroid_lat, centroid_lon, wkt).
No reprojection; WKT coordinates are (lon, lat), converted to [lat, lon] for Leaflet.
"""

import csv
import logging
import re
import sys
from pathlib import Path
from typing import Any

# Allow large WKT fields in CSV
csv.field_size_limit(min(sys.maxsize, 2**31 - 1))

from fastapi import APIRouter, HTTPException

logger = logging.getLogger(__name__)

router = APIRouter()

# Project root = hackathon repo root (backend/app/api/v1/endpoints -> 4 levels up to backend, 5 to project)
PROJECT_ROOT = Path(__file__).resolve().parents[5]
DATA_DIR = PROJECT_ROOT / "data"
INDUSTRIAL_CSV = DATA_DIR / "csidc_industrial_areas_chhattisgarh.csv"


def _parse_wkt_rings(wkt_str: str) -> list[list[list[float]]]:
    """Parse WKT Polygon/MultiPolygon; return list of rings as [[lon, lat], ...]. WKT uses (lon lat)."""
    if not wkt_str or not wkt_str.strip():
        return []
    rings: list[list[list[float]]] = []
    # Match innermost (( ... ))
    for match in re.finditer(r"\(\(([^()]+)\)\)", wkt_str):
        part = match.group(1)
        ring: list[list[float]] = []
        for pair in part.split(","):
            nums = pair.strip().split()
            if len(nums) >= 2:
                try:
                    lon, lat = float(nums[0]), float(nums[1])
                    if abs(lon) <= 180 and abs(lat) <= 90:
                        ring.append([lon, lat])
                except ValueError:
                    continue
        if len(ring) >= 3:
            rings.append(ring)
    if not rings:
        # Single ( ... ) ring
        m = re.search(r"\(([^()]+)\)", wkt_str)
        if m:
            ring = []
            for pair in m.group(1).split(","):
                nums = pair.strip().split()
                if len(nums) >= 2:
                    try:
                        lon, lat = float(nums[0]), float(nums[1])
                        if abs(lon) <= 180 and abs(lat) <= 90:
                            ring.append([lon, lat])
                    except ValueError:
                        continue
            if len(ring) >= 3:
                rings.append(ring)
    return rings


def load_industrial_areas() -> list[dict[str, Any]]:
    """Load CSV, parse WKT (WGS84 lon,lat), return list of { id, name, centroid, polygon } for Leaflet."""
    if not INDUSTRIAL_CSV.exists():
        logger.warning("Industrial areas CSV not found at %s", INDUSTRIAL_CSV)
        return []

    results: list[dict[str, Any]] = []

    with open(INDUSTRIAL_CSV, newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        if not reader.fieldnames or "wkt" not in reader.fieldnames:
            logger.warning("CSV missing 'wkt' column")
            return []

        for row in reader:
            try:
                wkt_str = (row.get("wkt") or "").strip()
                if not wkt_str:
                    continue
                rings = _parse_wkt_rings(wkt_str)
                if not rings:
                    continue

                # First ring exterior; convert to [lat, lon] for Leaflet
                exterior = [[p[1], p[0]] for p in rings[0]]
                if len(exterior) < 3:
                    continue

                location_name = (row.get("location_name") or row.get("industrial_area") or row.get("id") or "Unknown").strip()
                try:
                    centroid_lat = float(row.get("centroid_lat") or 0)
                    centroid_lon = float(row.get("centroid_lon") or 0)
                except (TypeError, ValueError):
                    centroid_lat = sum(p[0] for p in exterior) / len(exterior)
                    centroid_lon = sum(p[1] for p in exterior) / len(exterior)

                # API returns single exterior ring as polygon [[lat, lng], ...] for Leaflet
                results.append({
                    "id": (row.get("id") or "").strip() or f"ia-{len(results)}",
                    "name": location_name,
                    "centroid": [round(centroid_lat, 6), round(centroid_lon, 6)],
                    "latitude": round(centroid_lat, 6),
                    "longitude": round(centroid_lon, 6),
                    "polygon": exterior,
                    "coordinates_count": len(exterior),
                })
            except Exception as e:
                logger.debug("Skip row %s: %s", row.get("id"), e)
                continue

    return results


_cached_areas: list[dict[str, Any]] | None = None


def get_industrial_areas_cached() -> list[dict[str, Any]]:
    global _cached_areas
    if _cached_areas is None:
        _cached_areas = load_industrial_areas()
    return _cached_areas


@router.get("/industrial-areas", response_model=list)
async def get_industrial_areas():
    """
    Return all industrial areas from data/csidc_industrial_areas_chhattisgarh.csv (WGS84).
    Each item: { id, name, centroid: [lat, lng], polygon: [[lat, lng], ...] }.
    """
    try:
        return get_industrial_areas_cached()
    except Exception as e:
        logger.exception("Failed to load industrial areas")
        raise HTTPException(status_code=500, detail=str(e))
