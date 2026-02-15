"""AI Detection Endpoints"""
from fastapi import APIRouter, Depends, BackgroundTasks
from app.database import get_db
from sqlalchemy.ext.asyncio import AsyncSession

router = APIRouter()

@router.post("/run")
async def run_detection(
    parcel_ids: list[str],
    models: list[str] = ["sam", "dino", "change_detection"],
    async_mode: bool = True,
    db: AsyncSession = Depends(get_db)
):
    """Trigger AI detection pipeline using SAM + DINOv2"""
    # Would trigger Celery task to run ML models
    return {
        "status": "initiated",
        "parcel_count": len(parcel_ids),
        "models": models,
        "task_id": "sample-task-id"
    }

@router.get("/results/{parcel_id}")
async def get_detection_results(
    parcel_id: str,
    db: AsyncSession = Depends(get_db)
):
    """Get detection results for a parcel"""
    return {
        "parcel_id": parcel_id,
        "detections": [],
        "message": "Detection results will appear here"
    }
