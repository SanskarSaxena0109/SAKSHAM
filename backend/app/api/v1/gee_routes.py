"""
Google Earth Engine API Routes
Endpoints for land hoarding detection and ESG compliance monitoring
"""

from fastapi import APIRouter, HTTPException, BackgroundTasks, Depends
from pydantic import BaseModel, Field
from typing import Optional, Dict, Any
from datetime import datetime
import logging
from pathlib import Path
import uuid

from app.services.land_hoarding_detector import LandHoardingDetector
from app.services.esg_compliance_monitor import ESGComplianceMonitor
from app.services.gee_service import get_gee_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/gee", tags=["Google Earth Engine"])

# In-memory storage for analysis jobs (use Redis in production)
analysis_jobs: Dict[str, Dict[str, Any]] = {}


# Request/Response Models
class LandHoardingAnalysisRequest(BaseModel):
    """Request model for land hoarding analysis"""
    csv_path: str = Field(..., description="Path to CSV file with plot coordinates")
    reference_date: Optional[str] = Field(
        "2025-02-01",
        description="Reference allotment date (YYYY-MM-DD)"
    )
    status_filter: Optional[str] = Field(
        "Allotted",
        description="Filter plots by status"
    )
    max_workers: int = Field(
        3,
        ge=1,
        le=10,
        description="Number of parallel workers"
    )


class ESGComplianceAnalysisRequest(BaseModel):
    """Request model for ESG compliance analysis"""
    areas_csv: str = Field(..., description="Path to CSV with industrial areas")
    baseline_date: str = Field(..., description="Baseline date (YYYY-MM-DD)")
    current_date: Optional[str] = Field(
        None,
        description="Current date (defaults to today)"
    )
    buffer_meters: int = Field(
        500,
        ge=100,
        le=2000,
        description="Buffer distance around industrial areas"
    )


class AnalysisStatusResponse(BaseModel):
    """Response model for analysis status"""
    analysis_id: str
    status: str  # pending, processing, completed, failed
    progress: Optional[float] = None
    message: Optional[str] = None
    created_at: str
    completed_at: Optional[str] = None


class AnalysisResultResponse(BaseModel):
    """Response model for analysis results"""
    analysis_id: str
    analysis_type: str
    status: str
    results: Optional[Dict[str, Any]] = None
    error: Optional[str] = None


# Background task functions
def run_land_hoarding_analysis(
    analysis_id: str,
    csv_path: str,
    reference_date: str,
    status_filter: str,
    max_workers: int
):
    """Background task for land hoarding analysis"""
    try:
        # Update status
        analysis_jobs[analysis_id]['status'] = 'processing'
        
        # Run analysis
        detector = LandHoardingDetector()
        output_dir = f"./gee_results/land_hoarding/{analysis_id}"
        
        results = detector.analyze_csv(
            csv_path=csv_path,
            output_dir=output_dir,
            max_workers=max_workers,
            status_filter=status_filter
        )
        
        # Update job
        analysis_jobs[analysis_id]['status'] = 'completed'
        analysis_jobs[analysis_id]['results'] = results
        analysis_jobs[analysis_id]['completed_at'] = datetime.now().isoformat()
        
        logger.info(f"Land hoarding analysis {analysis_id} completed successfully")
        
    except Exception as e:
        logger.error(f"Land hoarding analysis {analysis_id} failed: {e}")
        analysis_jobs[analysis_id]['status'] = 'failed'
        analysis_jobs[analysis_id]['error'] = str(e)
        analysis_jobs[analysis_id]['completed_at'] = datetime.now().isoformat()


def run_esg_compliance_analysis(
    analysis_id: str,
    areas_csv: str,
    baseline_date: str,
    current_date: Optional[str],
    buffer_meters: int
):
    """Background task for ESG compliance analysis"""
    try:
        # Update status
        analysis_jobs[analysis_id]['status'] = 'processing'
        
        # Run analysis
        monitor = ESGComplianceMonitor()
        output_dir = f"./gee_results/esg_compliance/{analysis_id}"
        
        results = monitor.analyze_multiple_areas(
            areas_csv=areas_csv,
            baseline_date=baseline_date,
            current_date=current_date,
            buffer_meters=buffer_meters,
            output_dir=output_dir
        )
        
        # Update job
        analysis_jobs[analysis_id]['status'] = 'completed'
        analysis_jobs[analysis_id]['results'] = results
        analysis_jobs[analysis_id]['completed_at'] = datetime.now().isoformat()
        
        logger.info(f"ESG compliance analysis {analysis_id} completed successfully")
        
    except Exception as e:
        logger.error(f"ESG compliance analysis {analysis_id} failed: {e}")
        analysis_jobs[analysis_id]['status'] = 'failed'
        analysis_jobs[analysis_id]['error'] = str(e)
        analysis_jobs[analysis_id]['completed_at'] = datetime.now().isoformat()


# API Endpoints
@router.post("/land-hoarding/analyze", response_model=AnalysisStatusResponse)
async def analyze_land_hoarding(
    request: LandHoardingAnalysisRequest,
    background_tasks: BackgroundTasks
):
    """
    Start land hoarding detection analysis
    
    Analyzes plots from CSV to detect construction activity using NDBI.
    Returns analysis ID for tracking progress.
    """
    # Validate CSV path
    csv_path = Path(request.csv_path)
    if not csv_path.exists():
        raise HTTPException(status_code=404, detail=f"CSV file not found: {request.csv_path}")
    
    # Create analysis job
    analysis_id = str(uuid.uuid4())
    
    analysis_jobs[analysis_id] = {
        'analysis_id': analysis_id,
        'analysis_type': 'land_hoarding',
        'status': 'pending',
        'created_at': datetime.now().isoformat(),
        'parameters': request.model_dump()
    }
    
    # Start background task
    background_tasks.add_task(
        run_land_hoarding_analysis,
        analysis_id=analysis_id,
        csv_path=request.csv_path,
        reference_date=request.reference_date,
        status_filter=request.status_filter,
        max_workers=request.max_workers
    )
    
    logger.info(f"Started land hoarding analysis: {analysis_id}")
    
    return AnalysisStatusResponse(
        analysis_id=analysis_id,
        status='pending',
        message='Analysis started. Use /gee/analysis/{analysis_id}/status to check progress.',
        created_at=analysis_jobs[analysis_id]['created_at']
    )


@router.post("/esg-compliance/analyze", response_model=AnalysisStatusResponse)
async def analyze_esg_compliance(
    request: ESGComplianceAnalysisRequest,
    background_tasks: BackgroundTasks
):
    """
    Start ESG compliance monitoring analysis
    
    Analyzes industrial areas for vegetation loss using NDVI.
    Returns analysis ID for tracking progress.
    """
    # Validate CSV path
    csv_path = Path(request.areas_csv)
    if not csv_path.exists():
        raise HTTPException(status_code=404, detail=f"CSV file not found: {request.areas_csv}")
    
    # Create analysis job
    analysis_id = str(uuid.uuid4())
    
    analysis_jobs[analysis_id] = {
        'analysis_id': analysis_id,
        'analysis_type': 'esg_compliance',
        'status': 'pending',
        'created_at': datetime.now().isoformat(),
        'parameters': request.model_dump()
    }
    
    # Start background task
    background_tasks.add_task(
        run_esg_compliance_analysis,
        analysis_id=analysis_id,
        areas_csv=request.areas_csv,
        baseline_date=request.baseline_date,
        current_date=request.current_date,
        buffer_meters=request.buffer_meters
    )
    
    logger.info(f"Started ESG compliance analysis: {analysis_id}")
    
    return AnalysisStatusResponse(
        analysis_id=analysis_id,
        status='pending',
        message='Analysis started. Use /gee/analysis/{analysis_id}/status to check progress.',
        created_at=analysis_jobs[analysis_id]['created_at']
    )


@router.get("/analysis/{analysis_id}/status", response_model=AnalysisStatusResponse)
async def get_analysis_status(analysis_id: str):
    """Get status of an analysis job"""
    if analysis_id not in analysis_jobs:
        raise HTTPException(status_code=404, detail=f"Analysis not found: {analysis_id}")
    
    job = analysis_jobs[analysis_id]
    
    return AnalysisStatusResponse(
        analysis_id=analysis_id,
        status=job['status'],
        message=job.get('error') if job['status'] == 'failed' else None,
        created_at=job['created_at'],
        completed_at=job.get('completed_at')
    )


@router.get("/analysis/{analysis_id}/results", response_model=AnalysisResultResponse)
async def get_analysis_results(analysis_id: str):
    """Get results of a completed analysis"""
    if analysis_id not in analysis_jobs:
        raise HTTPException(status_code=404, detail=f"Analysis not found: {analysis_id}")
    
    job = analysis_jobs[analysis_id]
    
    if job['status'] not in ['completed', 'failed']:
        raise HTTPException(
            status_code=400,
            detail=f"Analysis not yet completed. Current status: {job['status']}"
        )
    
    return AnalysisResultResponse(
        analysis_id=analysis_id,
        analysis_type=job['analysis_type'],
        status=job['status'],
        results=job.get('results'),
        error=job.get('error')
    )


@router.get("/health")
async def gee_health_check():
    """Check GEE service health"""
    try:
        gee_service = get_gee_service()
        return {
            "status": "healthy",
            "gee_initialized": gee_service.initialized,
            "cache_dir": str(gee_service.cache_dir)
        }
    except Exception as e:
        return {
            "status": "unhealthy",
            "error": str(e)
        }


@router.get("/jobs")
async def list_analysis_jobs():
    """List all analysis jobs"""
    return {
        "total_jobs": len(analysis_jobs),
        "jobs": [
            {
                "analysis_id": job_id,
                "type": job['analysis_type'],
                "status": job['status'],
                "created_at": job['created_at']
            }
            for job_id, job in analysis_jobs.items()
        ]
    }
