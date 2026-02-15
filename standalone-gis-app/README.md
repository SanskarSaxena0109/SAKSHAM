# CSIDC Industrial Areas & Encroachments – Chhattisgarh (Leaflet GIS)

Plain HTML/CSS/JavaScript web app using **Leaflet**, **PapaParse**, and **Turf.js**. No React, no build step, no backend.

## How to run

1. **Serve the folder with a local HTTP server** (required so CSV files can be loaded via `fetch`).

   Using Node (npx):
   ```bash
   npx serve .
   ```
   Then open **http://localhost:3000** (or the URL shown).

   Using Python 3:
   ```bash
   python -m http.server 8080
   ```
   Then open **http://localhost:8080**.

2. **Or** open `index.html` directly in the browser only if your environment allows loading local CSV (e.g. some IDEs’ “Live Server”). Otherwise use the local server above.

## Data (single source of truth)

Canonical data lives in the repo root **`data/`** folder and is used by the backend API. This app can run in two ways:

- **With API:** Set `window.API_BASE = 'http://localhost:8000/api/v1'` before loading the app (e.g. in `index.html`) so industrial areas and encroachments are loaded from the backend (same data as the React app).
- **Standalone:** Without `API_BASE`, the app loads from **`data/`** in this folder. Keep `standalone-gis-app/data/` in sync with repo root **`data/`** when you update CSVs.

## Files

- **index.html** – Page structure, map container, sidebar, legend, script tags for Leaflet, PapaParse, Turf.js.
- **style.css** – Layout (grid), header, sidebar, map, legend, layer toggles, pick-mode.
- **app.js** – Map init, load from API (if `API_BASE` set) or CSV; WKT parse (lon/lat → Leaflet [lat, lon]); layer groups; point-in-polygon (Turf); encroachment scoring; labels; popups; pick-mode; search; export CSV.
- **data/csidc_industrial_areas_chhattisgarh.csv** – Industrial areas (copy of repo `data/`): id, industrial_area, location_name, location_code, centroid_lat, centroid_lon, wkt.
- **data/encroachments.csv** – Encroachments (copy of repo `data/`): encroach_id, type, lat, lon, severity, notes.

## Features

- **Map:** Leaflet + OSM tiles; industrial areas from CSV; WKT parsed and drawn as polygons (no reprojection; WKT lon/lat swapped to Leaflet [lat, lon]).
- **Labels:** Each polygon has a permanent label with **location_name**.
- **Popups:** location_name, id, total encroachments inside, encroachment score.
- **Encroachments:** Loaded from CSV; point-in-polygon (Turf) assigns each to an industrial area; score = sum(severity) per polygon; polygons coloured green / yellow / orange / red by score; legend on map.
- **Pick Plot:** Toggle “Pick Plot Location”, click map to place marker; sidebar shows lat/lon and which industrial area (or “Outside all”); export current point as a CSV row.
- **Encroachment Areas:** For each industrial area that has encroachments, a precise boundary is drawn around those points (convex hull for 2+ points, or a small buffer for a single point). Same score colours (green/yellow/orange/red); dashed outline. Toggle via “Encroachment Areas” in layer toggles.
- **Boundaries:** Industrial polygons support multiple WKT rings (outer + holes) so boundaries are drawn precisely; point-in-polygon uses the same rings for accurate containment.
- **Layer toggles:** Industrial Areas, Encroachments, Encroachment Areas, Picked Plot.
- **Search:** By location_name; zooms to that area and opens its popup.
- **Click polygon:** Thicker border, zoom to bounds, sidebar with location_name, id, encroachment_count, encroachment_score, list of encroachments inside (id, type, severity).

## Coordinate rule

- WKT in the CSV uses **(longitude latitude)**.
- Leaflet uses **[latitude, longitude]**.
- The app parses WKT and swaps to [lat, lon] for Leaflet only; no UTM or other reprojection.

## Tech

- Leaflet 1.9.4 (CDN)
- PapaParse 5.4.1 (CDN) for CSV
- Turf.js 6 (CDN) for `booleanPointInPolygon`
