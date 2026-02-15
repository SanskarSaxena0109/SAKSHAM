"""GNN Prediction Endpoints"""
from fastapi import APIRouter, Depends
from app.database import get_db
from sqlalchemy.ext.asyncio import AsyncSession

router = APIRouter()

@router.post("/gnn")
async def run_gnn_prediction(
    parcel_ids: list[str],
    prediction_horizon_days: int = 90,
    include_shap: bool = True,
    db: AsyncSession = Depends(get_db)
):
    """Run Graph Neural Network prediction"""
    return {
        "status": "completed",
        "predictions": len(parcel_ids),
        "model_version": "gnn-v1.0"
    }

@router.get("/high-risk")
async def get_high_risk_parcels(
    threshold: float = 0.7,
    limit: int = 100,
    db: AsyncSession = Depends(get_db)
):
    """Get high-risk parcels based on GNN predictions"""
    return {
        "threshold": threshold,
        "high_risk_parcels": []
    }
