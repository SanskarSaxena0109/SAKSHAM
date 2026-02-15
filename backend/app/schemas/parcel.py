"""Pydantic schemas for Land Parcels"""

from pydantic import BaseModel, Field
from typing import Optional, Dict, List
from datetime import datetime

class ParcelBase(BaseModel):
    khasra_no: str
    plot_no: str
    village: str
    tehsil: str
    district: str
    owner_name: Optional[str] = None
    owner_type: Optional[str] = None
    industry_type: Optional[str] = None
    approved_usage: Optional[str] = None
    current_usage: Optional[str] = None
    approved_height_m: Optional[float] = None
    area_hectares: Optional[float] = None
    area_sq_meters: Optional[float] = None

class ParcelCreate(ParcelBase):
    centroid: Optional[Dict] = None
    boundary: Optional[Dict] = None

class ParcelUpdate(BaseModel):
    owner_name: Optional[str] = None
    current_usage: Optional[str] = None
    payment_status: Optional[str] = None
    risk_score: Optional[int] = None
    violation_type: Optional[str] = None

class ParcelResponse(ParcelBase):
    id: str
    risk_score: int
    violation_type: str
    violation_probability: float
    payment_status: str
    ndvi: Optional[float] = None
    ndbi: Optional[float] = None
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True

class ParcelSearchResponse(BaseModel):
    id: str
    khasra_no: str
    plot_no: str
    owner_name: Optional[str]
    village: str
    tehsil: str
    district: str
    risk_score: int
    match_field: str
