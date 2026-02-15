# SAKSHAM Backend Architecture

## Production-Grade Geospatial AI Backend

### Tech Stack
- **Framework**: FastAPI (Python 3.11+)
- **Database**: PostgreSQL 15 + PostGIS 3.3
- **Vector DB**: Pinecone (for image embeddings)
- **ML Framework**: PyTorch 2.1 + PyTorch Geometric
- **Geo Processing**: Google Earth Engine API, Rasterio, GDAL
- **Task Queue**: Celery + Redis
- **Cache**: Redis 7.0
- **Containerization**: Docker + Docker Compose
- **Monitoring**: Prometheus + Grafana
- **API Docs**: Swagger UI (auto-generated)

### Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                         API GATEWAY (FastAPI)                    │
│                     https://api.saksham.gov.in                   │
└──────────┬──────────────────────────────────────────────────────┘
           │
           ├── /api/v1/parcels       (Land Records CRUD)
           ├── /api/v1/detect        (AI Detection Pipeline)
           ├── /api/v1/predict       (GNN Prediction)
           ├── /api/v1/satellite     (Imagery Service)
           ├── /api/v1/reports       (Report Generation)
           ├── /api/v1/analytics     (Statistics)
           └── /api/v1/csidc         (CSIDC Integration)
           │
           ▼
┌─────────────────────────────────────────────────────────────────┐
│                      MICROSERVICES LAYER                         │
├─────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │   Detection  │  │  Prediction  │  │   Reporting  │          │
│  │   Service    │  │   Service    │  │   Service    │          │
│  │  (SAM+DINO)  │  │    (GNN)     │  │  (XAI+PDF)   │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │  Satellite   │  │   Change     │  │    3D        │          │
│  │   Service    │  │  Detection   │  │ Photogram-   │          │
│  │ (GEE+S3)     │  │  (Siamese)   │  │   metry      │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
└─────────────────────────────────────────────────────────────────┘
           │
           ▼
┌─────────────────────────────────────────────────────────────────┐
│                         DATA LAYER                               │
├─────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │  PostgreSQL  │  │   Pinecone   │  │    Redis     │          │
│  │  + PostGIS   │  │  (Vectors)   │  │   (Cache)    │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │  MinIO/S3    │  │   Celery     │  │  GeoParquet  │          │
│  │  (Imagery)   │  │  (Tasks)     │  │  (Archive)   │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
└─────────────────────────────────────────────────────────────────┘
           │
           ▼
┌─────────────────────────────────────────────────────────────────┐
│                    EXTERNAL DATA SOURCES                         │
├─────────────────────────────────────────────────────────────────┤
│  • CG Bhuiya Portal API (https://bhuiyan.cg.nic.in)            │
│  • CSIDC Database (Chhattisgarh State Industrial Dev Corp)      │
│  • Sentinel Hub API (ESA Copernicus)                            │
│  • Google Earth Engine (GEE)                                     │
│  • Survey of India Topo Maps                                     │
│  • Revenue Department Legacy DB                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Database Schema (PostgreSQL + PostGIS)

### Core Tables

#### 1. `land_parcels` - Master Land Registry
```sql
CREATE TABLE land_parcels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    khasra_no VARCHAR(50) NOT NULL,
    plot_no VARCHAR(50) NOT NULL,
    village VARCHAR(100) NOT NULL,
    tehsil VARCHAR(100) NOT NULL,
    district VARCHAR(100) NOT NULL,
    state VARCHAR(50) DEFAULT 'Chhattisgarh',
    
    -- Geometry (PostGIS)
    centroid GEOGRAPHY(POINT, 4326),
    boundary GEOGRAPHY(POLYGON, 4326),
    
    -- Ownership
    owner_name VARCHAR(255),
    owner_type VARCHAR(50), -- individual/company/government
    owner_pan VARCHAR(10),
    owner_aadhaar VARCHAR(12) ENCRYPTED,
    
    -- Industrial Info
    industry_type VARCHAR(100),
    industry_category VARCHAR(50), -- CSIDC classification
    csidc_registration_no VARCHAR(50),
    
    -- Legal
    approved_usage TEXT,
    current_usage TEXT,
    approved_height_m DECIMAL(10,2),
    area_hectares DECIMAL(15,4),
    area_sq_meters DECIMAL(15,2),
    
    -- Timestamps
    registered_date TIMESTAMP,
    last_survey_date TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    
    -- Search optimization
    search_vector tsvector,
    
    -- Indexes
    UNIQUE(khasra_no, village, tehsil, district),
    INDEX idx_spatial_centroid USING GIST(centroid),
    INDEX idx_spatial_boundary USING GIST(boundary),
    INDEX idx_search USING GIN(search_vector)
);
```

#### 2. `satellite_detections` - AI Detection Results
```sql
CREATE TABLE satellite_detections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    parcel_id UUID REFERENCES land_parcels(id),
    detection_date TIMESTAMP NOT NULL,
    
    -- Satellite metadata
    satellite_source VARCHAR(50), -- Sentinel-2/Sentinel-1/Landsat
    image_id VARCHAR(100),
    cloud_cover DECIMAL(5,2),
    resolution_m DECIMAL(5,2),
    
    -- Detection results
    detected_height_m DECIMAL(10,2),
    detected_area_sq_m DECIMAL(15,2),
    detected_structures JSONB, -- Array of building footprints
    
    -- Spectral indices
    ndvi DECIMAL(6,4),
    ndbi DECIMAL(6,4),
    ndwi DECIMAL(6,4),
    
    -- Change detection
    change_type VARCHAR(50), -- vegetation_loss/new_construction/height_violation
    change_score DECIMAL(5,4),
    
    -- ML confidence
    model_confidence DECIMAL(5,4),
    model_version VARCHAR(20),
    
    -- Storage
    image_url TEXT,
    detection_mask_url TEXT,
    
    created_at TIMESTAMP DEFAULT NOW()
);
```

#### 3. `gnn_predictions` - Graph Neural Network Predictions
```sql
CREATE TABLE gnn_predictions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    parcel_id UUID REFERENCES land_parcels(id),
    prediction_date TIMESTAMP NOT NULL,
    
    -- Prediction
    violation_probability DECIMAL(5,4), -- 0-1
    predicted_violation_date DATE,
    confidence_interval JSONB, -- {lower: 0.75, upper: 0.95}
    
    -- Risk scoring
    risk_score INTEGER, -- 0-100
    risk_category VARCHAR(20), -- low/medium/high/critical
    
    -- GNN features
    neighbor_violations INTEGER,
    payment_delay_days INTEGER,
    construction_activity_score DECIMAL(5,4),
    
    -- Graph context
    connected_parcels JSONB, -- Array of related parcel IDs
    graph_edges JSONB, -- Edge weights and types
    
    -- Explainability (SHAP values)
    shap_values JSONB,
    top_features JSONB,
    
    -- Model metadata
    model_version VARCHAR(20),
    training_date TIMESTAMP,
    
    created_at TIMESTAMP DEFAULT NOW(),
    
    INDEX idx_parcel_date (parcel_id, prediction_date DESC)
);
```

#### 4. `payment_records` - Financial Tracking
```sql
CREATE TABLE payment_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    parcel_id UUID REFERENCES land_parcels(id),
    
    -- Payment details
    payment_type VARCHAR(50), -- lease/tax/penalty
    amount_inr DECIMAL(15,2),
    due_date DATE,
    payment_date DATE,
    status VARCHAR(20), -- paid/partial/defaulted
    
    -- Delay tracking
    delay_days INTEGER,
    penalty_amount DECIMAL(15,2),
    
    -- Transaction
    transaction_id VARCHAR(100),
    payment_mode VARCHAR(50),
    
    created_at TIMESTAMP DEFAULT NOW()
);
```

#### 5. `violation_alerts` - Alert Management
```sql
CREATE TABLE violation_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    parcel_id UUID REFERENCES land_parcels(id),
    
    -- Alert details
    alert_type VARCHAR(50), -- height/encroachment/usage/payment
    severity VARCHAR(20), -- low/medium/high/critical
    status VARCHAR(20), -- pending/investigating/resolved/legal_action
    
    -- Evidence
    detection_id UUID REFERENCES satellite_detections(id),
    prediction_id UUID REFERENCES gnn_predictions(id),
    evidence_urls JSONB, -- Array of image/document URLs
    
    -- Legal
    notice_sent BOOLEAN DEFAULT FALSE,
    notice_date TIMESTAMP,
    legal_case_no VARCHAR(100),
    
    -- Assignment
    assigned_officer_id UUID,
    assigned_date TIMESTAMP,
    resolution_date TIMESTAMP,
    resolution_notes TEXT,
    
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

#### 6. `csidc_integration` - Industrial Database Link
```sql
CREATE TABLE csidc_integration (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    parcel_id UUID REFERENCES land_parcels(id),
    
    -- CSIDC data
    csidc_unit_id VARCHAR(50) UNIQUE,
    industrial_estate_name VARCHAR(200),
    plot_allotment_date DATE,
    lease_period_years INTEGER,
    lease_expiry_date DATE,
    
    -- Investment
    approved_investment_inr DECIMAL(20,2),
    employment_generated INTEGER,
    production_capacity JSONB,
    
    -- Compliance
    pollution_clearance_no VARCHAR(50),
    pollution_clearance_expiry DATE,
    fire_safety_certificate VARCHAR(50),
    fire_safety_expiry DATE,
    
    -- Status
    operational_status VARCHAR(50), -- operational/under_construction/closed
    last_inspection_date DATE,
    compliance_score INTEGER, -- 0-100
    
    sync_timestamp TIMESTAMP DEFAULT NOW()
);
```

### Spatial Indexes & Triggers

```sql
-- Automatic search vector update
CREATE TRIGGER update_search_vector
BEFORE INSERT OR UPDATE ON land_parcels
FOR EACH ROW EXECUTE FUNCTION
  tsvector_update_trigger(search_vector, 'pg_catalog.english', 
    khasra_no, plot_no, owner_name, village, tehsil);

-- Auto-update timestamps
CREATE TRIGGER update_land_parcels_timestamp
BEFORE UPDATE ON land_parcels
FOR EACH ROW EXECUTE FUNCTION update_modified_column();

-- Spatial clustering for performance
CREATE INDEX idx_parcels_cluster 
ON land_parcels USING GIST(boundary) 
WITH (fillfactor=90);
```

## API Endpoints

### 1. Land Records API

#### GET /api/v1/parcels
```python
# Query parcels with spatial and attribute filters
GET /api/v1/parcels?
    district=Raipur&
    risk_score_gte=70&
    within_bbox=21.2,81.5,21.4,81.7&
    limit=100
```

#### GET /api/v1/parcels/search
```python
# Fast full-text search
GET /api/v1/parcels/search?q=Khasra%20142/1
GET /api/v1/parcels/search?q=Jindal%20Steel
```

#### POST /api/v1/parcels/bulk-sync
```python
# Sync with CSIDC/Bhuiya databases
POST /api/v1/parcels/bulk-sync
{
  "source": "csidc",
  "district": "Raipur",
  "date_from": "2024-01-01"
}
```

### 2. Detection API

#### POST /api/v1/detect/run
```python
# Trigger AI detection pipeline
POST /api/v1/detect/run
{
  "parcel_ids": ["uuid1", "uuid2"],
  "date_range": ["2024-01-01", "2024-12-31"],
  "models": ["sam", "dino", "change_detection"],
  "async": true
}
Response: {
  "task_id": "celery-task-uuid",
  "status_url": "/api/v1/tasks/celery-task-uuid"
}
```

#### GET /api/v1/detect/results/{parcel_id}
```python
# Get latest detection results
GET /api/v1/detect/results/uuid123?
    date_from=2024-01-01&
    include_images=true
```

### 3. Prediction API (GNN)

#### POST /api/v1/predict/gnn
```python
# Run GNN prediction
POST /api/v1/predict/gnn
{
  "parcel_ids": ["all"],  // or specific IDs
  "prediction_horizon_days": 90,
  "include_shap": true
}
```

#### GET /api/v1/predict/high-risk
```python
# Get high-risk parcels
GET /api/v1/predict/high-risk?
    threshold=0.7&
    district=Raipur&
    order_by=probability
```

### 4. Satellite API

#### POST /api/v1/satellite/fetch
```python
# Fetch satellite imagery
POST /api/v1/satellite/fetch
{
  "bbox": [21.2, 81.5, 21.4, 81.7],
  "date_range": ["2024-11-01", "2024-12-01"],
  "satellites": ["sentinel-2", "sentinel-1"],
  "cloud_cover_max": 20
}
```

#### GET /api/v1/satellite/timeseries/{parcel_id}
```python
# Get time series data
GET /api/v1/satellite/timeseries/uuid123?
    metrics=ndvi,ndbi,detected_area&
    interval=monthly
```

### 5. Reports API

#### POST /api/v1/reports/generate
```python
# Generate legal report
POST /api/v1/reports/generate
{
  "parcel_id": "uuid123",
  "report_type": "violation_notice",
  "include_3d": true,
  "include_shap": true,
  "format": "pdf"
}
Response: {
  "report_url": "https://storage.saksham.gov.in/reports/uuid123.pdf",
  "expires_at": "2024-12-31T23:59:59Z"
}
```

### 6. Analytics API

#### GET /api/v1/analytics/dashboard
```python
# Get dashboard statistics
GET /api/v1/analytics/dashboard?district=Raipur
```

#### GET /api/v1/analytics/violations-trend
```python
# Violation trends over time
GET /api/v1/analytics/violations-trend?
    period=monthly&
    district=all
```

## Data Sources & Integration

### 1. CSIDC Database Integration
```python
# Real CSIDC API connector (hypothetical - actual API TBD)
CSIDC_BASE_URL = "https://csidc.cg.gov.in/api/v1"
CSIDC_API_KEY = os.getenv("CSIDC_API_KEY")

async def sync_csidc_data(district: str):
    """
    Fetch industrial plot data from CSIDC
    """
    endpoint = f"{CSIDC_BASE_URL}/industrial-plots"
    params = {
        "district": district,
        "status": "allotted",
        "api_key": CSIDC_API_KEY
    }
    # Returns: unit_id, plot_no, area, owner, industry_type, etc.
```

### 2. CG Bhuiya Portal Integration
```python
# CG Land Records Portal
BHUIYA_URL = "https://bhuiyan.cg.nic.in/api"

async def fetch_land_record(khasra_no: str, village: str):
    """
    Fetch official land record
    """
    # Note: Actual API requires government credentials
    # This is simulated based on portal structure
```

### 3. Sentinel Hub (ESA Copernicus)
```python
SENTINEL_HUB_URL = "https://services.sentinel-hub.com"
SENTINEL_CLIENT_ID = os.getenv("SENTINEL_CLIENT_ID")

async def fetch_sentinel_imagery(bbox, date_range):
    """
    Fetch Sentinel-2 (optical) and Sentinel-1 (SAR) data
    """
    # Uses ESA Copernicus Open Access Hub
    # Free tier: 5000 requests/month
```

## ML Model Pipeline

### Module 1: SAM + DINOv2 (Perception)
```python
# models/perception.py
import torch
from segment_anything import sam_model_registry
from transformers import Dinov2Model

class PerceptionEngine:
    def __init__(self):
        self.sam = sam_model_registry["vit_h"](checkpoint="sam_vit_h.pth")
        self.dino = Dinov2Model.from_pretrained("facebook/dinov2-large")
    
    async def detect_buildings(self, satellite_image: np.ndarray):
        """
        Extract building footprints using SAM
        Returns: GeoJSON polygons
        """
        features = self.dino.get_features(satellite_image)
        masks = self.sam.predict(features)
        polygons = self.masks_to_polygons(masks)
        return polygons
```

### Module 2: Change Detection (Siamese Network)
```python
# models/change_detection.py
class ChangeDetector(nn.Module):
    def __init__(self):
        super().__init__()
        self.encoder = ResNet50()
        self.decoder = UNet()
    
    def forward(self, img_t0, img_t1):
        """
        Detect semantic changes between two time points
        """
        feat_t0 = self.encoder(img_t0)
        feat_t1 = self.encoder(img_t1)
        change_map = self.decoder(torch.cat([feat_t0, feat_t1]))
        return change_map  # Classes: no_change, new_construction, demolition
```

### Module 3: GNN Prediction
```python
# models/gnn_predictor.py
import torch_geometric as pyg

class ViolationGNN(torch.nn.Module):
    def __init__(self):
        self.conv1 = pyg.nn.GraphSAGE(in_channels=32, out_channels=64)
        self.conv2 = pyg.nn.GraphSAGE(64, 128)
        self.predictor = nn.Linear(128, 1)
    
    def forward(self, x, edge_index):
        """
        Predict violation probability for each parcel
        x: Node features (payment_delay, neighbor_violations, etc.)
        edge_index: Graph edges (adjacency, same_owner, etc.)
        """
        x = F.relu(self.conv1(x, edge_index))
        x = F.relu(self.conv2(x, edge_index))
        return torch.sigmoid(self.predictor(x))
```

### Module 4: XAI (SHAP)
```python
# models/explainability.py
import shap

class ExplainableAI:
    def explain_prediction(self, model, parcel_data):
        """
        Generate SHAP values for GNN prediction
        """
        explainer = shap.DeepExplainer(model, parcel_data)
        shap_values = explainer.shap_values(parcel_data)
        
        return {
            "features": ["payment_delay", "neighbor_violations", ...],
            "shap_values": shap_values.tolist(),
            "base_value": explainer.expected_value
        }
```

## Deployment

### Docker Compose
```yaml
version: '3.8'
services:
  api:
    build: ./api
    ports:
      - "8000:8000"
    environment:
      - DATABASE_URL=postgresql://user:pass@db:5432/saksham
      - REDIS_URL=redis://redis:6379
  
  db:
    image: postgis/postgis:15-3.3
    volumes:
      - pgdata:/var/lib/postgresql/data
  
  redis:
    image: redis:7-alpine
  
  celery:
    build: ./api
    command: celery -A tasks worker -l info
  
  ml-worker:
    image: pytorch/pytorch:2.1-cuda11.8-cudnn8
    build: ./ml-models
    volumes:
      - models:/models
    deploy:
      resources:
        reservations:
          devices:
            - driver: nvidia
              count: 1
```

## Performance Metrics
- **API Response Time**: < 200ms (p95)
- **Detection Throughput**: 1000 parcels/hour
- **GNN Prediction**: Real-time (< 1s for 10,000 parcels)
- **Database**: 10M+ parcels, < 100ms spatial queries
- **Uptime**: 99.9% SLA

## Security
- OAuth2 + JWT authentication
- Role-based access control (RBAC)
- Encrypted data at rest (AES-256)
- API rate limiting (1000 req/min)
- Audit logging (all actions logged)
