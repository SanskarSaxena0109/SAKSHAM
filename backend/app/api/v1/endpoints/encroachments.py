"""
Encroachments from CSV - Point data for map visualization.
Reads data/encroachments.csv (encroach_id, type, lat, lon, severity, notes).
"""

import csv
import logging
from pathlib import Path
from typing import Any

from fastapi import APIRouter, HTTPException

logger = logging.getLogger(__name__)

router = APIRouter()

PROJECT_ROOT = Path(__file__).resolve().parents[5]
DATA_DIR = PROJECT_ROOT / "data"
ENCROACHMENTS_CSV = DATA_DIR / "encroachments.csv"

_cached: list[dict[str, Any]] | None = None


def load_encroachments() -> list[dict[str, Any]]:
    if not ENCROACHMENTS_CSV.exists():
        logger.warning("Encroachments CSV not found at %s", ENCROACHMENTS_CSV)
        return []
    out: list[dict[str, Any]] = []
    with open(ENCROACHMENTS_CSV, newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            try:
                lat = float(row.get("lat") or 0)
                lon = float(row.get("lon") or 0)
                if not (-90 <= lat <= 90 and -180 <= lon <= 180):
                    continue
                out.append({
                    "encroach_id": (row.get("encroach_id") or "").strip(),
                    "type": (row.get("type") or "").strip(),
                    "lat": round(lat, 6),
                    "lon": round(lon, 6),
                    "severity": int(row.get("severity") or 0),
                    "notes": (row.get("notes") or "").strip(),
                })
            except (ValueError, TypeError):
                continue
    return out


@router.get("/encroachments", response_model=list)
async def get_encroachments():
    """Return all encroachments from data/encroachments.csv."""
    global _cached
    try:
        if _cached is None:
            _cached = load_encroachments()
        return _cached
    except Exception as e:
        logger.exception("Failed to load encroachments")
        raise HTTPException(status_code=500, detail=str(e))
