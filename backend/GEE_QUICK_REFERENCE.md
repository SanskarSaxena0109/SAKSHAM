# GEE Modules - Quick Reference

## 🚀 Quick Start

### 1. Authenticate (First Time Only)
```bash
python -c "import ee; ee.Authenticate()"
```

### 2. Install Dependencies
```bash
cd backend
pip install geemap==0.30.0 folium==0.15.1
```

### 3. Run Tests
```bash
python test_gee_modules.py
```

---

## 📊 Module 1: Land Hoarding Detection

**Purpose**: Find plots with no construction activity

### CLI Usage
```bash
python -m app.services.land_hoarding_detector \
  --csv ../data/csidc_industrial_areas_chhattisgarh.csv \
  --output ./results \
  --workers 3
```

### API Usage
```bash
# Start analysis
curl -X POST http://localhost:8000/api/v1/gee/land-hoarding/analyze \
  -H "Content-Type: application/json" \
  -d '{"csv_path": "../data/csidc_industrial_areas_chhattisgarh.csv"}'

# Check status
curl http://localhost:8000/api/v1/gee/analysis/{id}/status

# Get results
curl http://localhost:8000/api/v1/gee/analysis/{id}/results
```

### Classification
- 🟢 **COMPLIANT**: NDBI change > 0.15 (construction detected)
- 🟡 **MODERATE**: NDBI change 0.05-0.15 (some activity)
- 🔴 **VIOLATION**: NDBI change < 0.05 (no construction)

---

## 🌳 Module 2: ESG Compliance Monitoring

**Purpose**: Detect illegal vegetation loss

### CLI Usage
```bash
python -m app.services.esg_compliance_monitor \
  --csv ../data/csidc_industrial_areas_chhattisgarh.csv \
  --baseline 2025-02-01 \
  --current 2026-02-14 \
  --buffer 500
```

### API Usage
```bash
curl -X POST http://localhost:8000/api/v1/gee/esg-compliance/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "areas_csv": "../data/csidc_industrial_areas_chhattisgarh.csv",
    "baseline_date": "2025-02-01",
    "buffer_meters": 500
  }'
```

### Thresholds
- ✅ **COMPLIANT**: NDVI drop < 20%
- ❌ **VIOLATION**: NDVI drop ≥ 20%

---

## 📁 Output Files

### Land Hoarding
- `land_hoarding_report.csv` - Detailed per-plot analysis
- `land_hoarding_heatmap.geojson` - Color-coded map
- `summary.json` - Statistics

### ESG Compliance
- `esg_compliance_report.csv` - Per-area analysis
- `{area_id}_baseline_ndvi.tif` - Baseline vegetation
- `{area_id}_current_ndvi.tif` - Current vegetation
- `{area_id}_violations.tif` - Violation heatmap

---

## 🔧 Troubleshooting

### "GEE not initialized"
```bash
python -c "import ee; ee.Authenticate(); ee.Initialize()"
```

### "No imagery found"
- Normal if cloud cover is high
- Code uses ±15 day buffer automatically

### Slow performance
- Results are cached (2nd run is instant)
- Reduce `--workers` to 2 if memory constrained

---

## 📚 Documentation

- **Setup Guide**: `backend/GEE_SETUP_GUIDE.md`
- **Walkthrough**: See artifacts
- **API Docs**: http://localhost:8000/api/docs

---

## 🎯 Key Files

| File | Purpose |
|------|---------|
| `app/services/gee_service.py` | Core GEE service |
| `app/services/land_hoarding_detector.py` | Land hoarding module |
| `app/services/esg_compliance_monitor.py` | ESG compliance module |
| `app/api/v1/gee_routes.py` | API endpoints |
| `test_gee_modules.py` | Test suite |
