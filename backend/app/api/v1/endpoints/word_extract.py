"""
Extract data from Word (.docx) documents.
Returns tables (with headers) and paragraphs for use in the portal.
"""

import io
import logging
import re
from typing import Any, Dict, List

from fastapi import APIRouter, File, HTTPException, UploadFile

logger = logging.getLogger(__name__)

router = APIRouter()

try:
    from docx import Document
    from docx.table import Table
    from docx.text.paragraph import Paragraph
except ImportError:
    Document = None  # type: ignore


def _cell_text(cell) -> str:
    return (cell.text or "").strip()


def _normalize_header(h: str) -> str:
    """Normalize column header for mapping (lowercase, no extra spaces)."""
    return re.sub(r"\s+", " ", (h or "").strip().lower())


def _extract_tables(doc) -> List[Dict[str, Any]]:
    """Extract all tables; first row as headers, rest as rows of dicts."""
    result = []
    for table in doc.tables:
        if not table.rows:
            continue
        headers = [_cell_text(cell) for cell in table.rows[0].cells]
        # Normalize for mapping
        normalized = [_normalize_header(h) for h in headers]
        rows = []
        for row in table.rows[1:]:
            cells = [_cell_text(cell) for cell in row.cells]
            row_dict = {}
            for i, h in enumerate(headers):
                if i < len(cells):
                    row_dict[h] = cells[i]
            if row_dict:
                rows.append(row_dict)
        result.append({
            "headers": headers,
            "normalized_headers": normalized,
            "rows": rows,
        })
    return result


def _extract_paragraphs(doc) -> List[str]:
    """Extract non-empty paragraph texts."""
    return [p.text.strip() for p in doc.paragraphs if p.text.strip()]


def _map_to_locations(tables: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    Map extracted table rows to location records for the map.
    Looks for columns: name/industry/industrial area, owner/allottee, location/village,
    latitude/lat, longitude/lng (or similar).
    """
    locations = []
    # Common column name variants (normalized)
    name_keys = ("name", "industry", "industrial", "industrial area", "area", "location name", "unit name")
    owner_keys = ("owner", "allottee", "owner name", "company", "lessee")
    loc_keys = ("location", "village", "address", "area name", "estate")
    lat_keys = ("latitude", "lat", "lat.")
    lng_keys = ("longitude", "lng", "long", "lon", "long.")

    for tbl in tables:
        for row in tbl.get("rows", []):
            # Prefer dict with original keys; build normalized lookup
            norm_row = {_normalize_header(k): (v or "").strip() for k, v in row.items()}
            name = ""
            for k in name_keys:
                if k in norm_row and norm_row[k]:
                    name = norm_row[k]
                    break
            if not name:
                name = next((str(v) for v in row.values() if v), "")
            owner = ""
            for k in owner_keys:
                if k in norm_row and norm_row[k]:
                    owner = norm_row[k]
                    break
            location = ""
            for k in loc_keys:
                if k in norm_row and norm_row[k]:
                    location = norm_row[k]
                    break
            lat_val = None
            lng_val = None
            for k in lat_keys:
                if k in norm_row and norm_row[k]:
                    try:
                        lat_val = float(re.sub(r"[^\d.\-]", "", norm_row[k]))
                        break
                    except ValueError:
                        pass
            for k in lng_keys:
                if k in norm_row and norm_row[k]:
                    try:
                        lng_val = float(re.sub(r"[^\d.\-]", "", norm_row[k]))
                        break
                    except ValueError:
                        pass
            locations.append({
                "name": name or "—",
                "owner": owner or "—",
                "location": location or "—",
                "latitude": lat_val,
                "longitude": lng_val,
                "raw": row,
            })
    return locations


@router.post("/extract-word")
async def extract_word(file: UploadFile = File(...)):
    """
    Extract tables and text from a Word (.docx) document.
    Returns tables (first row = headers), paragraphs, and a mapped list of
    locations (industry name, owner, location, lat/lng when present).
    """
    if not Document:
        raise HTTPException(
            status_code=503,
            detail="Word extraction not available: install python-docx",
        )
    if not file.filename or not file.filename.lower().endswith(".docx"):
        raise HTTPException(
            status_code=400,
            detail="Only .docx files are supported",
        )
    try:
        content = await file.read()
        doc = Document(io.BytesIO(content))
    except Exception as e:
        logger.exception("Failed to open Word document")
        raise HTTPException(status_code=400, detail=f"Invalid or corrupted .docx: {e}")

    try:
        tables = _extract_tables(doc)
        paragraphs = _extract_paragraphs(doc)
        locations = _map_to_locations(tables)
    except Exception as e:
        logger.exception("Failed to extract content")
        raise HTTPException(status_code=500, detail=str(e))

    return {
        "filename": file.filename,
        "tables": tables,
        "paragraphs": paragraphs,
        "locations": locations,
        "summary": {
            "table_count": len(tables),
            "total_rows": sum(len(t.get("rows", [])) for t in tables),
            "location_count": len(locations),
            "with_coordinates": sum(1 for loc in locations if loc.get("latitude") is not None and loc.get("longitude") is not None),
        },
    }
