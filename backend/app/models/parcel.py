"""Land Parcel Database Model"""

from sqlalchemy import Column, String, Float, Integer, DateTime, Boolean, Text, JSON
from sqlalchemy.dialects.postgresql import UUID
from geoalchemy2 import Geometry
from datetime import datetime
import uuid

from app.database import Base

class LandParcel(Base):
    __tablename__ = "land_parcels"
    
    # Primary Key
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    
    # Land Identification
    khasra_no = Column(String(50), nullable=False, index=True)
    plot_no = Column(String(50), nullable=False)
    village = Column(String(100), nullable=False, index=True)
    tehsil = Column(String(100), nullable=False)
    district = Column(String(100), nullable=False, index=True)
    state = Column(String(50), default="Chhattisgarh")
    
    # Geometry (PostGIS)
    centroid = Column(Geometry('POINT', srid=4326))
    boundary = Column(Geometry('POLYGON', srid=4326))
    
    # Ownership
    owner_name = Column(String(255))
    owner_type = Column(String(50))  # individual/company/government
    owner_pan = Column(String(10))
    
    # Industrial Info
    industry_type = Column(String(100))
    industry_category = Column(String(50))
    csidc_registration_no = Column(String(50))
    
    # Legal & Usage
    approved_usage = Column(Text)
    current_usage = Column(Text)
    approved_height_m = Column(Float)
    detected_height_m = Column(Float)
    area_hectares = Column(Float)
    area_sq_meters = Column(Float)
    
    # Risk & Violations
    risk_score = Column(Integer, default=0)
    violation_type = Column(String(50), default='none')
    violation_probability = Column(Float, default=0.0)
    
    # Payment
    payment_status = Column(String(20), default='paid')
    last_payment_date = Column(DateTime)
    payment_delay_days = Column(Integer, default=0)
    
    # Satellite Metrics
    ndvi = Column(Float)
    ndbi = Column(Float)
    last_satellite_update = Column(DateTime)
    
    # Metadata
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # JSON fields for flexible data
    satellite_images = Column(JSON)
    detection_metadata = Column(JSON)
    
    def __repr__(self):
        return f"<LandParcel {self.khasra_no} - {self.village}>"
