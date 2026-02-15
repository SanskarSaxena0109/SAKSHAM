"""
Google Earth Engine Service Module
Provides core GEE functionality for satellite imagery analysis
Optimized for Intel i7-13620H processor
"""

import ee
import geemap
import os
import logging
from datetime import datetime, timedelta
from typing import Optional, Tuple, Dict, Any, List
from pathlib import Path
import json

logger = logging.getLogger(__name__)


class GEEService:
    """Google Earth Engine service for satellite imagery analysis"""
    
    def __init__(self, cache_dir: str = "./gee_cache"):
        """
        Initialize GEE service
        
        Args:
            cache_dir: Directory for caching downloaded imagery
        """
        self.cache_dir = Path(cache_dir)
        self.cache_dir.mkdir(parents=True, exist_ok=True)
        self.initialized = False
        
    def initialize(self, service_account: Optional[str] = None, 
                   private_key_path: Optional[str] = None) -> bool:
        """
        Initialize and authenticate with Google Earth Engine
        
        Args:
            service_account: GEE service account email (optional)
            private_key_path: Path to service account private key (optional)
            
        Returns:
            True if initialization successful
        """
        try:
            if service_account and private_key_path:
                # Service account authentication (for production)
                credentials = ee.ServiceAccountCredentials(
                    service_account, 
                    private_key_path
                )
                ee.Initialize(credentials)
                logger.info("GEE initialized with service account")
            else:
                # User authentication (for development)
                try:
                    ee.Initialize()
                    logger.info("GEE initialized with existing credentials")
                except Exception:
                    logger.info("Authenticating with Google Earth Engine...")
                    ee.Authenticate()
                    ee.Initialize()
                    logger.info("GEE authentication successful")
            
            self.initialized = True
            return True
            
        except Exception as e:
            logger.error(f"Failed to initialize GEE: {e}")
            raise RuntimeError(f"GEE initialization failed: {e}")
    
    def get_sentinel2_image(
        self,
        roi: ee.Geometry,
        start_date: str,
        end_date: str,
        cloud_cover_max: int = 20
    ) -> Optional[ee.Image]:
        """
        Get cloud-free Sentinel-2 imagery for region of interest
        
        Args:
            roi: Region of interest (ee.Geometry)
            start_date: Start date (YYYY-MM-DD)
            end_date: End date (YYYY-MM-DD)
            cloud_cover_max: Maximum cloud cover percentage (default: 20)
            
        Returns:
            Median composite Sentinel-2 image or None if no imagery available
        """
        if not self.initialized:
            raise RuntimeError("GEE not initialized. Call initialize() first.")
        
        try:
            # Query Sentinel-2 Surface Reflectance collection
            collection = (ee.ImageCollection('COPERNICUS/S2_SR')
                         .filterBounds(roi)
                         .filterDate(start_date, end_date)
                         .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', cloud_cover_max)))
            
            # Check if any images available
            count = collection.size().getInfo()
            if count == 0:
                logger.warning(f"No Sentinel-2 imagery found for {start_date} to {end_date}")
                return None
            
            logger.info(f"Found {count} Sentinel-2 images for date range")
            
            # Create median composite to remove clouds
            image = collection.median().clip(roi)
            
            return image
            
        except Exception as e:
            logger.error(f"Error fetching Sentinel-2 imagery: {e}")
            return None
    
    def calculate_ndbi(self, image: ee.Image) -> ee.Image:
        """
        Calculate Normalized Difference Built-Up Index (NDBI)
        NDBI = (SWIR - NIR) / (SWIR + NIR)
        
        Higher values indicate built-up areas (concrete, steel)
        
        Args:
            image: Sentinel-2 image
            
        Returns:
            NDBI image (values range from -1 to 1)
        """
        # Sentinel-2 bands: B8 = NIR, B11 = SWIR
        nir = image.select('B8')
        swir = image.select('B11')
        
        ndbi = swir.subtract(nir).divide(swir.add(nir)).rename('NDBI')
        
        return ndbi
    
    def calculate_ndvi(self, image: ee.Image) -> ee.Image:
        """
        Calculate Normalized Difference Vegetation Index (NDVI)
        NDVI = (NIR - Red) / (NIR + Red)
        
        Higher values indicate healthy vegetation
        
        Args:
            image: Sentinel-2 image
            
        Returns:
            NDVI image (values range from -1 to 1)
        """
        # Sentinel-2 bands: B8 = NIR, B4 = Red
        nir = image.select('B8')
        red = image.select('B4')
        
        ndvi = nir.subtract(red).divide(nir.add(red)).rename('NDVI')
        
        return ndvi
    
    def get_ndbi_statistics(
        self,
        ndbi_image: ee.Image,
        roi: ee.Geometry,
        scale: int = 30
    ) -> Dict[str, float]:
        """
        Calculate NDBI statistics for a region
        
        Args:
            ndbi_image: NDBI image
            roi: Region of interest
            scale: Resolution in meters (default: 30m for Sentinel-2)
            
        Returns:
            Dictionary with mean, median, min, max NDBI values
        """
        try:
            stats = ndbi_image.reduceRegion(
                reducer=ee.Reducer.mean()
                    .combine(ee.Reducer.median(), '', True)
                    .combine(ee.Reducer.min(), '', True)
                    .combine(ee.Reducer.max(), '', True),
                geometry=roi,
                scale=scale,
                maxPixels=1e9
            ).getInfo()
            
            return {
                'mean': stats.get('NDBI_mean', 0),
                'median': stats.get('NDBI_median', 0),
                'min': stats.get('NDBI_min', 0),
                'max': stats.get('NDBI_max', 0)
            }
            
        except Exception as e:
            logger.error(f"Error calculating NDBI statistics: {e}")
            return {'mean': 0, 'median': 0, 'min': 0, 'max': 0}
    
    def get_ndvi_statistics(
        self,
        ndvi_image: ee.Image,
        roi: ee.Geometry,
        scale: int = 30
    ) -> Dict[str, float]:
        """
        Calculate NDVI statistics for a region
        
        Args:
            ndvi_image: NDVI image
            roi: Region of interest
            scale: Resolution in meters (default: 30m for Sentinel-2)
            
        Returns:
            Dictionary with mean, median, min, max NDVI values
        """
        try:
            stats = ndvi_image.reduceRegion(
                reducer=ee.Reducer.mean()
                    .combine(ee.Reducer.median(), '', True)
                    .combine(ee.Reducer.min(), '', True)
                    .combine(ee.Reducer.max(), '', True),
                geometry=roi,
                scale=scale,
                maxPixels=1e9
            ).getInfo()
            
            return {
                'mean': stats.get('NDVI_mean', 0),
                'median': stats.get('NDVI_median', 0),
                'min': stats.get('NDVI_min', 0),
                'max': stats.get('NDVI_max', 0)
            }
            
        except Exception as e:
            logger.error(f"Error calculating NDVI statistics: {e}")
            return {'mean': 0, 'median': 0, 'min': 0, 'max': 0}
    
    def create_point_roi(
        self,
        lat: float,
        lon: float,
        buffer_meters: int = 100
    ) -> ee.Geometry:
        """
        Create a region of interest around a point
        
        Args:
            lat: Latitude
            lon: Longitude
            buffer_meters: Buffer distance in meters (default: 100m)
            
        Returns:
            ee.Geometry representing the buffered point
        """
        point = ee.Geometry.Point([lon, lat])
        roi = point.buffer(buffer_meters)
        return roi
    
    def create_polygon_roi(self, coordinates: List[List[float]]) -> ee.Geometry:
        """
        Create a polygon region of interest
        
        Args:
            coordinates: List of [lon, lat] coordinate pairs
            
        Returns:
            ee.Geometry.Polygon
        """
        return ee.Geometry.Polygon(coordinates)
    
    def export_to_geotiff(
        self,
        image: ee.Image,
        roi: ee.Geometry,
        filename: str,
        scale: int = 30
    ) -> str:
        """
        Export image to GeoTIFF file
        
        Args:
            image: Image to export
            roi: Region of interest
            filename: Output filename (without extension)
            scale: Resolution in meters
            
        Returns:
            Path to exported file
        """
        output_path = self.cache_dir / f"{filename}.tif"
        
        try:
            # Use geemap for local export
            geemap.ee_export_image(
                image,
                filename=str(output_path),
                scale=scale,
                region=roi,
                file_per_band=False
            )
            
            logger.info(f"Exported image to {output_path}")
            return str(output_path)
            
        except Exception as e:
            logger.error(f"Error exporting image: {e}")
            raise
    
    def visualize_ndbi(
        self,
        ndbi_image: ee.Image,
        roi: ee.Geometry,
        output_filename: str
    ) -> str:
        """
        Create visualization of NDBI with color palette
        
        Args:
            ndbi_image: NDBI image
            roi: Region of interest
            output_filename: Output filename
            
        Returns:
            Path to visualization image
        """
        # Color palette: red (low NDBI/vegetation) to yellow to green (high NDBI/built-up)
        vis_params = {
            'min': -0.5,
            'max': 0.5,
            'palette': ['blue', 'white', 'red', 'yellow', 'green']
        }
        
        # Create RGB visualization
        rgb_image = ndbi_image.visualize(**vis_params)
        
        # Export
        return self.export_to_geotiff(rgb_image, roi, output_filename)
    
    def visualize_ndvi(
        self,
        ndvi_image: ee.Image,
        roi: ee.Geometry,
        output_filename: str
    ) -> str:
        """
        Create visualization of NDVI with color palette
        
        Args:
            ndvi_image: NDVI image
            roi: Region of interest
            output_filename: Output filename
            
        Returns:
            Path to visualization image
        """
        # Color palette: brown (no vegetation) to yellow to green (healthy vegetation)
        vis_params = {
            'min': -0.2,
            'max': 0.8,
            'palette': ['brown', 'yellow', 'lightgreen', 'green', 'darkgreen']
        }
        
        # Create RGB visualization
        rgb_image = ndvi_image.visualize(**vis_params)
        
        # Export
        return self.export_to_geotiff(rgb_image, roi, output_filename)
    
    def get_date_range_with_buffer(
        self,
        target_date: str,
        buffer_days: int = 15
    ) -> Tuple[str, str]:
        """
        Get date range with buffer around target date
        
        Args:
            target_date: Target date (YYYY-MM-DD)
            buffer_days: Days before and after (default: 15)
            
        Returns:
            Tuple of (start_date, end_date) as strings
        """
        target = datetime.strptime(target_date, '%Y-%m-%d')
        start = target - timedelta(days=buffer_days)
        end = target + timedelta(days=buffer_days)
        
        return (start.strftime('%Y-%m-%d'), end.strftime('%Y-%m-%d'))
    
    def cache_exists(self, cache_key: str) -> bool:
        """Check if cached result exists"""
        cache_file = self.cache_dir / f"{cache_key}.json"
        return cache_file.exists()
    
    def get_from_cache(self, cache_key: str) -> Optional[Dict[str, Any]]:
        """Retrieve result from cache"""
        cache_file = self.cache_dir / f"{cache_key}.json"
        if cache_file.exists():
            with open(cache_file, 'r') as f:
                return json.load(f)
        return None
    
    def save_to_cache(self, cache_key: str, data: Dict[str, Any]) -> None:
        """Save result to cache"""
        cache_file = self.cache_dir / f"{cache_key}.json"
        with open(cache_file, 'w') as f:
            json.dump(data, f, indent=2)


# Global singleton instance
_gee_service: Optional[GEEService] = None


def get_gee_service(cache_dir: str = "./gee_cache") -> GEEService:
    """
    Get or create GEE service singleton
    
    Args:
        cache_dir: Cache directory path
        
    Returns:
        GEEService instance
    """
    global _gee_service
    
    if _gee_service is None:
        _gee_service = GEEService(cache_dir=cache_dir)
        _gee_service.initialize()
    
    return _gee_service
