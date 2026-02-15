"""
Simplified Land Parcels API - Direct SQL queries
"""

from fastapi import APIRouter, Query
from typing import List, Optional
from sqlalchemy import text
from app.database import engine

router = APIRouter()

@router.get("/")
async def get_all_parcels(
    district: Optional[str] = None,
    risk_gte: Optional[int] = None,
    violation_type: Optional[str] = None,
    limit: int = Query(100, ge=1, le=1000)
):
    """Get all land parcels with optional filters"""
    
    query = "SELECT * FROM land_parcels WHERE 1=1"
    params = {}
    
    if district:
        query += " AND district = :district"
        params["district"] = district
    if risk_gte is not None:
        query += " AND risk_score >= :risk_gte"
        params["risk_gte"] = risk_gte
    if violation_type:
        query += " AND violation_type = :violation_type"
        params["violation_type"] = violation_type
    
    query += " ORDER BY risk_score DESC LIMIT :limit"
    params["limit"] = limit
    
    async with engine.connect() as conn:
        result = await conn.execute(text(query), params)
        rows = result.fetchall()
        columns = result.keys()
        
        parcels = []
        for row in rows:
            parcel = dict(zip(columns, row))
            # Convert dates to strings for JSON
            if parcel.get('last_payment_date'):
                parcel['last_payment_date'] = str(parcel['last_payment_date'])
            if parcel.get('last_satellite_update'):
                parcel['last_satellite_update'] = str(parcel['last_satellite_update'])
            if parcel.get('created_at'):
                parcel['created_at'] = str(parcel['created_at'])
            if parcel.get('updated_at'):
                parcel['updated_at'] = str(parcel['updated_at'])
            parcels.append(parcel)
        
        return parcels

@router.get("/search")
async def search_parcels(
    q: str = Query(..., min_length=1),
    limit: int = Query(20, ge=1, le=100)
):
    """Search parcels by khasra, plot, owner name, or village"""
    
    search_term = f"%{q}%"
    
    query = """
        SELECT * FROM land_parcels 
        WHERE khasra_no ILIKE :q 
           OR plot_no ILIKE :q 
           OR owner_name ILIKE :q 
           OR village ILIKE :q
        ORDER BY risk_score DESC
        LIMIT :limit
    """
    
    async with engine.connect() as conn:
        result = await conn.execute(text(query), {"q": search_term, "limit": limit})
        rows = result.fetchall()
        columns = result.keys()
        
        parcels = []
        for row in rows:
            parcel = dict(zip(columns, row))
            if parcel.get('last_payment_date'):
                parcel['last_payment_date'] = str(parcel['last_payment_date'])
            parcels.append(parcel)
        
        return parcels

@router.get("/stats")
async def get_statistics():
    """Get summary statistics"""
    
    query = """
        SELECT 
            COUNT(*) as total_parcels,
            SUM(area_hectares) as total_area,
            AVG(risk_score) as avg_risk,
            COUNT(CASE WHEN risk_score >= 70 THEN 1 END) as high_risk,
            COUNT(CASE WHEN risk_score >= 30 AND risk_score < 70 THEN 1 END) as medium_risk,
            COUNT(CASE WHEN risk_score < 30 THEN 1 END) as low_risk,
            COUNT(CASE WHEN violation_type != 'none' THEN 1 END) as total_violations,
            SUM(area_sq_meters * 2500) as estimated_loss
        FROM land_parcels
    """
    
    async with engine.connect() as conn:
        result = await conn.execute(text(query))
        row = result.fetchone()
        
        return {
            "total_parcels": row[0] or 0,
            "total_area_hectares": float(row[1] or 0),
            "avg_risk_score": round(float(row[2] or 0), 1),
            "high_risk": row[3] or 0,
            "medium_risk": row[4] or 0,
            "low_risk": row[5] or 0,
            "total_violations": row[6] or 0,
            "estimated_loss": float(row[7] or 0)
        }

@router.get("/{parcel_id}")
async def get_parcel(parcel_id: str):
    """Get a specific parcel by ID"""
    
    query = "SELECT * FROM land_parcels WHERE id = :id"
    
    async with engine.connect() as conn:
        result = await conn.execute(text(query), {"id": parcel_id})
        row = result.fetchone()
        
        if not row:
            return {"error": "Parcel not found"}
        
        columns = result.keys()
        parcel = dict(zip(columns, row))
        
        if parcel.get('last_payment_date'):
            parcel['last_payment_date'] = str(parcel['last_payment_date'])
        if parcel.get('created_at'):
            parcel['created_at'] = str(parcel['created_at'])
        if parcel.get('updated_at'):
            parcel['updated_at'] = str(parcel['updated_at'])
        
        return parcel
