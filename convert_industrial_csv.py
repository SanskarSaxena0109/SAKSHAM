#!/usr/bin/env python3
"""
Convert industrial_areas.csv (WKT in UTM zone 43N) to JSON with WGS84 coordinates.
Outputs: public/industrial_areas.json for frontend consumption.
"""

import csv
import json
import sys
from pathlib import Path
from typing import Any

# Increase CSV field size limit for large WKT geometries
csv.field_size_limit(min(sys.maxsize, 2**31 - 1))

try:
    from shapely import wkt
    from pyproj import Transformer
except ImportError:
    print("Installing required packages...")
    import subprocess
    subprocess.check_call([sys.executable, "-m", "pip", "install", "-q", "shapely", "pyproj"])
    from shapely import wkt
    from pyproj import Transformer

# Configuration
PROJECT_ROOT = Path(__file__).resolve().parent
CSV_PATH = PROJECT_ROOT / "industrial_areas.csv"
OUTPUT_PATH = PROJECT_ROOT / "public" / "industrial_areas.json"

# Chhattisgarh area: UTM Zone 43N
SOURCE_CRS = "EPSG:32643"  # WGS 84 / UTM zone 43N
TARGET_CRS = "EPSG:4326"   # WGS 84 lat/lng

transformer = Transformer.from_crs(SOURCE_CRS, TARGET_CRS, always_xy=True)


def transform_ring(ring: list[tuple[float, float]]) -> list[list[float]]:
    """Transform (x, y) in projected CRS to [[lng, lat], ...] WGS84."""
    out = []
    for x, y in ring:
        lng, lat = transformer.transform(x, y)
        out.append([round(lng, 6), round(lat, 6)])
    return out


def polygon_centroid(coords: list[list[float]]) -> tuple[float, float]:
    """Compute centroid as (lat, lng) for label placement."""
    if not coords:
        return (21.25, 81.63)  # Chhattisgarh center fallback
    n = len(coords)
    cx = sum(c[0] for c in coords) / n  # avg lng
    cy = sum(c[1] for c in coords) / n  # avg lat
    return (round(cy, 6), round(cx, 6))  # return as (lat, lng)


def load_industrial_areas() -> list[dict[str, Any]]:
    """Load CSV, parse WKT, convert to WGS84."""
    if not CSV_PATH.exists():
        print(f"ERROR: {CSV_PATH} not found!")
        return []

    results = []

    try:
        with open(CSV_PATH, newline="", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            if not reader.fieldnames or "wkt" not in reader.fieldnames:
                print("ERROR: CSV missing 'wkt' column")
                return []

            for idx, row in enumerate(reader, 1):
                try:
                    wkt_str = row.get("wkt", "").strip()
                    if not wkt_str:
                        print(f"  Row {idx}: Skipped (empty WKT)")
                        continue

                    # Parse WKT geometry
                    geom = wkt.loads(wkt_str)
                    name = (row.get("industrial") or row.get("name") or row.get("id") or "Unknown").strip()

                    # Extract polygon (handle MultiPolygon)
                    if geom.geom_type == "MultiPolygon":
                        poly = geom.geoms[0] if geom.geoms else None
                    else:
                        poly = geom

                    if poly is None or poly.is_empty:
                        print(f"  Row {idx}: Skipped (empty geometry)")
                        continue

                    exterior = poly.exterior
                    if exterior is None:
                        print(f"  Row {idx}: Skipped (no exterior ring)")
                        continue

                    ring = [(float(x), float(y)) for x, y, *_ in exterior.coords]
                    if len(ring) < 3:
                        print(f"  Row {idx}: Skipped (insufficient vertices)")
                        continue

                    # Transform to WGS84
                    polygon_wgs84 = transform_ring(ring)
                    # Leaflet format: [lat, lng] per point
                    polygon_lat_lng = [[p[1], p[0]] for p in polygon_wgs84]

                    # Parse bbox values
                    def safe_float(v):
                        try:
                            return round(float(v), 6) if v else None
                        except (TypeError, ValueError):
                            return None

                    centroid_lat, centroid_lng = polygon_centroid(polygon_wgs84)

                    area_data = {
                        "id": row.get("id", "").strip() or f"ia-{len(results)}",
                        "name": name,
                        "geometry_type": (row.get("geometry_type") or "").strip(),
                        "bbox_minx": safe_float(row.get("bbox_minx")),
                        "bbox_miny": safe_float(row.get("bbox_miny")),
                        "bbox_maxx": safe_float(row.get("bbox_maxx")),
                        "bbox_maxy": safe_float(row.get("bbox_maxy")),
                        "centroid": [centroid_lat, centroid_lng],
                        "latitude": centroid_lat,
                        "longitude": centroid_lng,
                        "polygon": polygon_lat_lng,
                        "coordinates_count": len(polygon_lat_lng),
                    }

                    results.append(area_data)
                    print(f"  ✓ Row {idx}: {name} ({len(polygon_lat_lng)} points)")

                except Exception as e:
                    print(f"  ✗ Row {idx}: {str(e)}")
                    continue

    except Exception as e:
        print(f"ERROR reading CSV: {e}")
        return []

    return results


def main():
    print(f"Converting {CSV_PATH} → WGS84 JSON...")
    print()

    areas = load_industrial_areas()

    if not areas:
        print("ERROR: No industrial areas loaded!")
        return False

    # Create output directory
    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)

    # Write JSON
    with open(OUTPUT_PATH, "w", encoding="utf-8") as f:
        json.dump(areas, f, indent=2)

    print()
    print(f"✓ Successfully converted {len(areas)} industrial areas")
    print(f"✓ Output: {OUTPUT_PATH}")
    print(f"  Size: {OUTPUT_PATH.stat().st_size:,} bytes")

    return True


if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)
