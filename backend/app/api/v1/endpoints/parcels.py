"""
Land Parcels API Endpoints
"""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_, and_, case, text
from typing import List, Optional
from datetime import datetime
import logging

from app.database import get_db
from app.models.parcel import LandParcel
from app.schemas.parcel import ParcelResponse, ParcelCreate, ParcelUpdate, ParcelSearchResponse
from geoalchemy2.shape import to_shape
from shapely.geometry import shape, Point
import json

logger = logging.getLogger(__name__)

router = APIRouter()

@router.get("/", response_model=List[ParcelResponse])
async def get_parcels(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    district: Optional[str] = None,
    tehsil: Optional[str] = None,
    village: Optional[str] = None,
    risk_score_gte: Optional[int] = None,
    risk_score_lte: Optional[int] = None,
    violation_type: Optional[str] = None,
    owner_type: Optional[str] = None,
    db: AsyncSession = Depends(get_db)
):
    """
    Get land parcels with optional filters
    
    Parameters:
    - skip: Number of records to skip (pagination)
    - limit: Maximum number of records to return
    - district: Filter by district
    - tehsil: Filter by tehsil
    - village: Filter by village
    - risk_score_gte: Minimum risk score
    - risk_score_lte: Maximum risk score
    - violation_type: Filter by violation type
    - owner_type: Filter by owner type (individual/company/government)
    """
    
    # Build query
    query = select(LandParcel)
    
    filters = []
    if district:
        filters.append(LandParcel.district == district)
    if tehsil:
        filters.append(LandParcel.tehsil == tehsil)
    if village:
        filters.append(LandParcel.village == village)
    if risk_score_gte is not None:
        filters.append(LandParcel.risk_score >= risk_score_gte)
    if risk_score_lte is not None:
        filters.append(LandParcel.risk_score <= risk_score_lte)
    if violation_type:
        filters.append(LandParcel.violation_type == violation_type)
    if owner_type:
        filters.append(LandParcel.owner_type == owner_type)
    
    if filters:
        query = query.where(and_(*filters))
    
    query = query.offset(skip).limit(limit)
    
    result = await db.execute(query)
    parcels = result.scalars().all()
    
    return parcels

@router.get("/search", response_model=List[ParcelSearchResponse])
async def search_parcels(
    q: str = Query(..., min_length=1, description="Search query (Khasra No, Plot No, Owner Name, Village)"),
    limit: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db)
):
    """
    Fast full-text search for land parcels
    
    Searches across: Khasra No, Plot No, Owner Name, Village
    """
    
    # PostgreSQL full-text search
    search_term = f"%{q}%"
    
    query = select(LandParcel).where(
        or_(
            LandParcel.khasra_no.ilike(search_term),
            LandParcel.plot_no.ilike(search_term),
            LandParcel.owner_name.ilike(search_term),
            LandParcel.village.ilike(search_term)
        )
    ).limit(limit)
    
    result = await db.execute(query)
    parcels = result.scalars().all()
    
    # Transform to search response format
    search_results = []
    for parcel in parcels:
        search_results.append({
            "id": str(parcel.id),
            "khasra_no": parcel.khasra_no,
            "plot_no": parcel.plot_no,
            "owner_name": parcel.owner_name,
            "village": parcel.village,
            "tehsil": parcel.tehsil,
            "district": parcel.district,
            "risk_score": parcel.risk_score,
            "match_field": "multiple"  # Could be enhanced to show which field matched
        })
    
    return search_results

@router.get("/{parcel_id}", response_model=ParcelResponse)
async def get_parcel(
    parcel_id: str,
    db: AsyncSession = Depends(get_db)
):
    """Get a specific land parcel by ID"""
    
    query = select(LandParcel).where(LandParcel.id == parcel_id)
    result = await db.execute(query)
    parcel = result.scalar_one_or_none()
    
    if not parcel:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Parcel {parcel_id} not found"
        )
    
    return parcel

@router.post("/", response_model=ParcelResponse, status_code=status.HTTP_201_CREATED)
async def create_parcel(
    parcel_data: ParcelCreate,
    db: AsyncSession = Depends(get_db)
):
    """Create a new land parcel"""
    
    # Check if parcel already exists
    existing = await db.execute(
        select(LandParcel).where(
            and_(
                LandParcel.khasra_no == parcel_data.khasra_no,
                LandParcel.village == parcel_data.village,
                LandParcel.tehsil == parcel_data.tehsil,
                LandParcel.district == parcel_data.district
            )
        )
    )
    
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Parcel with this Khasra No already exists in this village"
        )
    
    # Create new parcel
    new_parcel = LandParcel(**parcel_data.model_dump())
    db.add(new_parcel)
    await db.commit()
    await db.refresh(new_parcel)
    
    logger.info(f"Created new parcel: {new_parcel.id}")
    
    return new_parcel

@router.put("/{parcel_id}", response_model=ParcelResponse)
async def update_parcel(
    parcel_id: str,
    parcel_update: ParcelUpdate,
    db: AsyncSession = Depends(get_db)
):
    """Update an existing land parcel"""
    
    query = select(LandParcel).where(LandParcel.id == parcel_id)
    result = await db.execute(query)
    parcel = result.scalar_one_or_none()
    
    if not parcel:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Parcel {parcel_id} not found"
        )
    
    # Update fields
    update_data = parcel_update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(parcel, field, value)
    
    parcel.updated_at = datetime.utcnow()
    
    await db.commit()
    await db.refresh(parcel)
    
    logger.info(f"Updated parcel: {parcel_id}")
    
    return parcel

@router.delete("/{parcel_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_parcel(
    parcel_id: str,
    db: AsyncSession = Depends(get_db)
):
    """Delete a land parcel"""
    
    query = select(LandParcel).where(LandParcel.id == parcel_id)
    result = await db.execute(query)
    parcel = result.scalar_one_or_none()
    
    if not parcel:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Parcel {parcel_id} not found"
        )
    
    db.delete(parcel)
    await db.commit()
    
    logger.info(f"Deleted parcel: {parcel_id}")
    
    return None

@router.get("/nearby/{parcel_id}")
async def get_nearby_parcels(
    parcel_id: str,
    radius_m: int = Query(500, description="Search radius in meters"),
    limit: int = Query(10, ge=1, le=50),
    db: AsyncSession = Depends(get_db)
):
    """
    Get parcels within a specified radius of a given parcel
    Uses PostGIS spatial functions
    """
    
    # Get the source parcel
    query = select(LandParcel).where(LandParcel.id == parcel_id)
    result = await db.execute(query)
    source_parcel = result.scalar_one_or_none()
    
    if not source_parcel:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Parcel {parcel_id} not found"
        )
    
    # Find nearby parcels using PostGIS ST_DWithin
    # This is a raw SQL example - in production, use GeoAlchemy2 functions
    nearby_query = text("""
        SELECT id, khasra_no, plot_no, owner_name, village, risk_score,
               ST_Distance(centroid, ST_SetSRID(ST_MakePoint(:lon, :lat), 4326)::geography) as distance_m
        FROM land_parcels
        WHERE id != :parcel_id
        AND ST_DWithin(
            centroid,
            ST_SetSRID(ST_MakePoint(:lon, :lat), 4326)::geography,
            :radius_m
        )
        ORDER BY distance_m
        LIMIT :limit
    """)

    # Execute raw SQL (in production, use proper GeoAlchemy2 methods)
    result = await db.execute(nearby_query, {
        "parcel_id": parcel_id,
        "lon": source_parcel.centroid.x,
        "lat": source_parcel.centroid.y,
        "radius_m": radius_m,
        "limit": limit
    })
    nearby_parcels = result.fetchall()
    
    return {
        "source_parcel_id": parcel_id,
        "radius_m": radius_m,
        "count": len(nearby_parcels),
        "parcels": [
            {
                "id": str(row.id),
                "khasra_no": row.khasra_no,
                "plot_no": row.plot_no,
                "owner_name": row.owner_name,
                "village": row.village,
                "risk_score": row.risk_score,
                "distance_m": round(row.distance_m, 2)
            }
            for row in nearby_parcels
        ]
    }

@router.post("/bulk-sync")
async def bulk_sync_parcels(
    source: str = Query(..., description="Data source: csidc, bhuiya, manual"),
    district: Optional[str] = None,
    db: AsyncSession = Depends(get_db)
):
    """
    Bulk synchronize parcels from external sources
    
    Sources:
    - csidc: CSIDC industrial database
    - bhuiya: CG Bhuiya portal
    - manual: Manual CSV upload
    """
    
    # This would trigger a Celery task in production
    from app.tasks.sync_tasks import sync_csidc_data, sync_bhuiya_data
    
    if source == "csidc":
        task = sync_csidc_data.delay(district=district)
        return {
            "status": "initiated",
            "task_id": task.id,
            "source": "csidc",
            "message": "CSIDC data sync started"
        }
    elif source == "bhuiya":
        task = sync_bhuiya_data.delay(district=district)
        return {
            "status": "initiated",
            "task_id": task.id,
            "source": "bhuiya",
            "message": "Bhuiya portal sync started"
        }
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unknown source: {source}"
        )

@router.get("/statistics/summary")
async def get_statistics(
    district: Optional[str] = None,
    db: AsyncSession = Depends(get_db)
):
    """Get summary statistics for land parcels"""
    
    # Build base query
    query = select(
        func.count(LandParcel.id).label("total_parcels"),
        func.sum(LandParcel.area_hectares).label("total_area_hectares"),
        func.avg(LandParcel.risk_score).label("avg_risk_score"),
        func.sum(
            case((LandParcel.violation_type != 'none', 1), else_=0)
        ).label("total_violations")
    )
    
    if district:
        query = query.where(LandParcel.district == district)
    
    result = await db.execute(query)
    stats = result.one()
    
    return {
        "district": district or "All",
        "total_parcels": stats.total_parcels or 0,
        "total_area_hectares": float(stats.total_area_hectares or 0),
        "average_risk_score": round(float(stats.avg_risk_score or 0), 2),
        "total_violations": stats.total_violations or 0
    }
