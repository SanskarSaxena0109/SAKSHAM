"""
API v1 Router
"""

from fastapi import APIRouter
from app.api.v1.endpoints import parcels, detection, prediction, satellite, reports, analytics, csidc, parcels_simple, industrial_areas, encroachments, word_extract, email
from app.api.v1.endpoints import full_api
# Temporarily disabled due to geemap/IPython compatibility issue
# from app.api.v1 import gee_routes

api_router = APIRouter()

# Use simplified parcels API that works with our table
api_router.include_router(parcels_simple.router, prefix="/parcels", tags=["Land Records"])
# api_router.include_router(parcels.router, prefix="/parcels-orm", tags=["Land Records ORM"])
api_router.include_router(detection.router, prefix="/detect", tags=["AI Detection"])
api_router.include_router(prediction.router, prefix="/predict", tags=["GNN Prediction"])
api_router.include_router(satellite.router, prefix="/satellite", tags=["Satellite Imagery"])
api_router.include_router(reports.router, prefix="/reports", tags=["Reports"])
api_router.include_router(analytics.router, prefix="/analytics", tags=["Analytics"])
api_router.include_router(csidc.router, prefix="/csidc", tags=["CSIDC Integration"])
api_router.include_router(industrial_areas.router, tags=["Industrial Areas"])
api_router.include_router(encroachments.router, tags=["Encroachments"])
api_router.include_router(word_extract.router, tags=["Word Extract"])
api_router.include_router(email.router, tags=["Email"])

# Full API with authentication, notifications, cases, etc.
api_router.include_router(full_api.router, tags=["Full API"])

# Google Earth Engine routes (disabled temporarily)
# api_router.include_router(gee_routes.router, tags=["Google Earth Engine"])
