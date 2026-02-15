# Google Earth Engine Setup and Usage Guide

## Quick Start

This guide will help you set up and use the Google Earth Engine (GEE) modules for CSIDC Industrial Policy 2024-30 monitoring.

## Prerequisites

1. **Python 3.8+** (already installed)
2. **Google Account** for Earth Engine authentication
3. **Intel i7-13620H** (your current system - optimized for this)

## Installation

### Step 1: Install Dependencies

The required packages are already in `requirements.txt`. Install them:

```bash
cd backend
pip install geemap==0.30.0 earthengine-api==0.1.384 folium==0.15.1 tqdm
```

Or install all requirements:

```bash
pip install -r requirements.txt
```

### Step 2: Authenticate with Google Earth Engine

**First-time setup only:**

```bash
python -c "import ee; ee.Authenticate()"
```

This will:
1. Open your browser
2. Ask you to sign in with your Google account
3. Grant Earth Engine permissions
4. Save credentials locally

**Test authentication:**

```bash
python -c "import ee; ee.Initialize(); print('GEE initialized successfully!')"
```

## Usage

### Module 1: Land Hoarding Detection

Detects plots with no construction activity despite being allotted.

#### Command Line Usage

```bash
cd backend
python -m app.services.land_hoarding_detector \
  --csv ../data/csidc_industrial_areas_chhattisgarh.csv \
  --output ./results/land_hoarding \
  --workers 3 \
  --status Allotted
```

**Parameters:**
- `--csv`: Path to CSV with plot coordinates
- `--output`: Output directory for results
- `--workers`: Number of parallel workers (default: 3, optimal for i7-13620H)
- `--status`: Filter plots by status (default: "Allotted")

**Expected Output:**
```
Analyzing plots: 100%|████████████████| 20/20 [05:23<00:00, 16.2s/it]

============================================================
LAND HOARDING DETECTION SUMMARY
============================================================
Total Plots Analyzed: 20
Violations Detected:  8 (40.0%)
Moderate Activity:    5
Compliant Plots:      7
Errors:               0
Avg NDBI Change:      0.0823
============================================================

Outputs saved to: ./results/land_hoarding
  - Detailed Report: land_hoarding_report.csv
  - Heatmap GeoJSON: land_hoarding_heatmap.geojson
  - Summary:         summary.json
============================================================
```

**Output Files:**
1. **land_hoarding_report.csv** - Detailed analysis for each plot
2. **land_hoarding_heatmap.geojson** - Color-coded map (load in QGIS or geojson.io)
3. **summary.json** - Summary statistics

#### API Usage

Start the backend server:

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

**Start Analysis:**

```bash
curl -X POST http://localhost:8000/api/v1/gee/land-hoarding/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "csv_path": "../data/csidc_industrial_areas_chhattisgarh.csv",
    "reference_date": "2025-02-01",
    "status_filter": "Allotted",
    "max_workers": 3
  }'
```

Response:
```json
{
  "analysis_id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "status": "pending",
  "message": "Analysis started...",
  "created_at": "2026-02-14T07:15:00"
}
```

**Check Status:**

```bash
curl http://localhost:8000/api/v1/gee/analysis/{analysis_id}/status
```

**Get Results:**

```bash
curl http://localhost:8000/api/v1/gee/analysis/{analysis_id}/results
```

### Module 2: ESG Compliance Monitoring

Monitors vegetation loss in buffer zones around industrial parks.

#### Command Line Usage

```bash
cd backend
python -m app.services.esg_compliance_monitor \
  --csv ../data/csidc_industrial_areas_chhattisgarh.csv \
  --baseline 2025-02-01 \
  --current 2026-02-14 \
  --buffer 500 \
  --output ./results/esg_compliance
```

**Parameters:**
- `--csv`: Path to CSV with industrial areas (must have `wkt` column)
- `--baseline`: Baseline date (YYYY-MM-DD)
- `--current`: Current date (defaults to today)
- `--buffer`: Buffer distance in meters (default: 500m)
- `--output`: Output directory

**Expected Output:**
```
============================================================
ESG COMPLIANCE MONITORING SUMMARY
============================================================
Total Areas Analyzed:     20
Violations Detected:      3 (15.0%)
Total Affected Area:      45.23 hectares
Avg NDVI Change:          -8.45%
============================================================

Outputs saved to: ./results/esg_compliance
============================================================
```

**Output Files:**
1. **esg_compliance_report.csv** - Detailed analysis per industrial area
2. **{area_id}_baseline_ndvi.tif** - Baseline NDVI visualization
3. **{area_id}_current_ndvi.tif** - Current NDVI visualization
4. **{area_id}_violations.tif** - Violation heatmap
5. **summary.json** - Summary statistics

#### API Usage

```bash
curl -X POST http://localhost:8000/api/v1/gee/esg-compliance/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "areas_csv": "../data/csidc_industrial_areas_chhattisgarh.csv",
    "baseline_date": "2025-02-01",
    "current_date": "2026-02-14",
    "buffer_meters": 500
  }'
```

## Understanding the Results

### Land Hoarding Classification

- **🟢 GREEN (Compliant)**: NDBI increase > 0.15 → Significant construction detected
- **🟡 YELLOW (Moderate)**: NDBI increase 0.05-0.15 → Some activity
- **🔴 RED (Violation)**: NDBI change < 0.05 → No construction (policy violation)

### ESG Compliance Thresholds

- **✅ Compliant**: NDVI drop < 20%
- **❌ Violation**: NDVI drop ≥ 20% → Illegal vegetation loss

### NDBI (Built-Up Index)

- Range: -1 to +1
- Higher values = More built-up area (concrete, steel)
- Typical values:
  - Barren land: -0.2 to 0.1
  - Under construction: 0.1 to 0.3
  - Fully built: 0.3 to 0.5

### NDVI (Vegetation Index)

- Range: -1 to +1
- Higher values = More vegetation
- Typical values:
  - Water/barren: -0.2 to 0.1
  - Sparse vegetation: 0.1 to 0.3
  - Healthy vegetation: 0.3 to 0.8

## Visualizing Results

### Option 1: QGIS (Recommended for GeoTIFF)

1. Download QGIS: https://qgis.org/
2. Open QGIS
3. Drag and drop `.tif` files into QGIS
4. Layer → Properties → Symbology to adjust colors

### Option 2: geojson.io (For GeoJSON)

1. Go to https://geojson.io/
2. Drag and drop `land_hoarding_heatmap.geojson`
3. View color-coded violations on map

### Option 3: Python Visualization

```python
import geopandas as gpd
import matplotlib.pyplot as plt

# Load GeoJSON
gdf = gpd.read_file('land_hoarding_heatmap.geojson')

# Plot
fig, ax = plt.subplots(figsize=(12, 8))
gdf.plot(ax=ax, column='violation_status', 
         legend=True, cmap='RdYlGn')
plt.title('Land Hoarding Violations')
plt.show()
```

## Performance Optimization

Your Intel i7-13620H has:
- 10 cores (6 Performance + 4 Efficiency)
- 16 threads

**Recommended Settings:**
- `max_workers=3` for land hoarding (balances speed vs memory)
- Processing time: ~15-20 seconds per plot
- Memory usage: ~2-3 GB for 20 plots

**To process faster (if you have more RAM):**
```bash
--workers 5  # Use more parallel workers
```

## Troubleshooting

### Error: "GEE not initialized"

**Solution:**
```bash
python -c "import ee; ee.Authenticate(); ee.Initialize()"
```

### Error: "No imagery found"

**Cause:** Cloud cover too high or date range has no Sentinel-2 data

**Solution:** The code automatically uses ±15 days buffer. If still failing, the area might not have Sentinel-2 coverage.

### Error: "Rate limit exceeded"

**Cause:** Too many GEE requests

**Solution:** 
- Reduce `max_workers` to 2
- Wait a few minutes between runs
- Use caching (results are automatically cached)

### Slow Performance

**Solutions:**
1. Results are cached - second run will be instant
2. Reduce buffer size for ESG analysis
3. Process fewer plots at once

## API Documentation

Once the server is running, visit:

- **Swagger UI**: http://localhost:8000/api/docs
- **ReDoc**: http://localhost:8000/api/redoc

Navigate to "Google Earth Engine" section to see all endpoints.

## Integration with Dashboard

The generated GeoJSON files can be directly loaded into your existing Leaflet/Mapbox dashboard:

```javascript
// Load land hoarding heatmap
fetch('/api/v1/gee/analysis/{analysis_id}/results')
  .then(res => res.json())
  .then(data => {
    // Add to map
    L.geoJSON(data.results.geojson, {
      pointToLayer: (feature, latlng) => {
        return L.circleMarker(latlng, {
          radius: 8,
          fillColor: feature.properties.color,
          color: '#000',
          weight: 1,
          opacity: 1,
          fillOpacity: 0.8
        });
      }
    }).addTo(map);
  });
```

## Next Steps

1. **Test with sample data**: Run both modules on your CSV
2. **Review results**: Check the generated reports and visualizations
3. **Integrate with dashboard**: Use the API endpoints in your frontend
4. **Schedule regular monitoring**: Set up cron jobs for automated analysis

## Support

For issues or questions:
1. Check the logs in `backend/logs/`
2. Review the implementation plan
3. Test with smaller datasets first
