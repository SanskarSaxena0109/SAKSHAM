"""
ESG & Green Compliance Monitoring Module
Uses NDVI (Normalized Difference Vegetation Index) to detect vegetation loss
Monitors buffer zones around industrial parks for environmental violations
"""

import logging
from datetime import datetime
from typing import Dict, List, Optional, Tuple
from pathlib import Path
import json
import ee

from app.services.gee_service import get_gee_service, GEEService

logger = logging.getLogger(__name__)


class ESGComplianceMonitor:
    """Monitors ESG compliance using vegetation index analysis"""
    
    # Violation threshold
    NDVI_DROP_THRESHOLD = 20.0  # 20% drop in NDVI indicates violation
    
    # Default buffer distances (meters)
    DEFAULT_BUFFER_METERS = 500
    
    def __init__(self, gee_service: Optional[GEEService] = None):
        """
        Initialize ESG compliance monitor
        
        Args:
            gee_service: GEE service instance (creates new if None)
        """
        self.gee = gee_service or get_gee_service()
    
    def analyze_industrial_area(
        self,
        area_id: str,
        area_name: str,
        polygon_coords: List[List[float]],
        baseline_date: str,
        current_date: Optional[str] = None,
        buffer_meters: int = DEFAULT_BUFFER_METERS,
        output_dir: Optional[str] = None
    ) -> Dict:
        """
        Analyze ESG compliance for an industrial area
        
        Args:
            area_id: Industrial area ID (e.g., "SIL-01")
            area_name: Industrial area name (e.g., "Siltara Phase 1")
            polygon_coords: Polygon coordinates [[lon, lat], ...]
            baseline_date: Baseline date for comparison (YYYY-MM-DD)
            current_date: Current date (defaults to today)
            buffer_meters: Buffer distance around industrial area (default: 500m)
            output_dir: Output directory for visualizations
            
        Returns:
            Dictionary with analysis results
        """
        if current_date is None:
            current_date = datetime.now().strftime('%Y-%m-%d')
        
        # Create cache key
        cache_key = f"esg_compliance_{area_id}_{baseline_date}_{current_date}_{buffer_meters}"
        
        # Check cache
        cached = self.gee.get_from_cache(cache_key)
        if cached:
            logger.info(f"Using cached results for area {area_id}")
            return cached
        
        try:
            # Create industrial area polygon
            industrial_polygon = self.gee.create_polygon_roi(polygon_coords)
            
            # Create buffer zone (excluding industrial area itself)
            buffer_zone = industrial_polygon.buffer(buffer_meters)
            analysis_zone = buffer_zone.difference(industrial_polygon)
            
            # Get baseline imagery
            baseline_start, baseline_end = self.gee.get_date_range_with_buffer(
                baseline_date, buffer_days=15
            )
            baseline_image = self.gee.get_sentinel2_image(
                analysis_zone, baseline_start, baseline_end
            )
            
            if baseline_image is None:
                logger.warning(f"No baseline imagery for area {area_id}")
                return self._create_error_result(area_id, "No baseline imagery available")
            
            # Get current imagery
            current_start, current_end = self.gee.get_date_range_with_buffer(
                current_date, buffer_days=15
            )
            current_image = self.gee.get_sentinel2_image(
                analysis_zone, current_start, current_end
            )
            
            if current_image is None:
                logger.warning(f"No current imagery for area {area_id}")
                return self._create_error_result(area_id, "No current imagery available")
            
            # Calculate NDVI for both periods
            baseline_ndvi = self.gee.calculate_ndvi(baseline_image)
            current_ndvi = self.gee.calculate_ndvi(current_image)
            
            # Get statistics
            baseline_stats = self.gee.get_ndvi_statistics(baseline_ndvi, analysis_zone)
            current_stats = self.gee.get_ndvi_statistics(current_ndvi, analysis_zone)
            
            # Calculate change
            ndvi_change = current_stats['mean'] - baseline_stats['mean']
            ndvi_change_percent = (ndvi_change / baseline_stats['mean'] * 100) if baseline_stats['mean'] != 0 else 0
            
            # Detect violation
            violation_detected = ndvi_change_percent < -self.NDVI_DROP_THRESHOLD
            
            # Calculate affected area (pixels with >20% NDVI drop)
            ndvi_diff = current_ndvi.subtract(baseline_ndvi)
            ndvi_diff_percent = ndvi_diff.divide(baseline_ndvi).multiply(100)
            
            # Mask for significant drops
            violation_mask = ndvi_diff_percent.lt(-self.NDVI_DROP_THRESHOLD)
            
            # Calculate area in hectares (30m pixel = 900 sq m = 0.09 hectares)
            pixel_area = ee.Image.pixelArea()
            affected_area_sq_m = violation_mask.multiply(pixel_area).reduceRegion(
                reducer=ee.Reducer.sum(),
                geometry=analysis_zone,
                scale=30,
                maxPixels=1e9
            ).getInfo()
            
            affected_area_hectares = affected_area_sq_m.get('NDVI', 0) / 10000
            
            result = {
                'area_id': area_id,
                'area_name': area_name,
                'baseline_date': baseline_date,
                'current_date': current_date,
                'buffer_meters': buffer_meters,
                'baseline_ndvi_mean': round(baseline_stats['mean'], 4),
                'baseline_ndvi_median': round(baseline_stats['median'], 4),
                'current_ndvi_mean': round(current_stats['mean'], 4),
                'current_ndvi_median': round(current_stats['median'], 4),
                'ndvi_change': round(ndvi_change, 4),
                'ndvi_change_percent': round(ndvi_change_percent, 2),
                'violation_detected': violation_detected,
                'affected_area_hectares': round(affected_area_hectares, 2),
                'imagery_dates': {
                    'baseline_start': baseline_start,
                    'baseline_end': baseline_end,
                    'current_start': current_start,
                    'current_end': current_end
                }
            }
            
            # Generate visualizations if output directory specified
            if output_dir:
                output_path = Path(output_dir)
                output_path.mkdir(parents=True, exist_ok=True)
                
                # Export baseline NDVI
                baseline_vis = self.gee.visualize_ndvi(
                    baseline_ndvi,
                    analysis_zone,
                    f"{area_id}_baseline_ndvi"
                )
                
                # Export current NDVI
                current_vis = self.gee.visualize_ndvi(
                    current_ndvi,
                    analysis_zone,
                    f"{area_id}_current_ndvi"
                )
                
                # Export violation mask
                violation_vis_params = {
                    'min': 0,
                    'max': 1,
                    'palette': ['white', 'red']
                }
                violation_rgb = violation_mask.visualize(**violation_vis_params)
                violation_vis = self.gee.export_to_geotiff(
                    violation_rgb,
                    analysis_zone,
                    f"{area_id}_violations"
                )
                
                result['visualizations'] = {
                    'baseline_ndvi': baseline_vis,
                    'current_ndvi': current_vis,
                    'violation_map': violation_vis
                }
                
                logger.info(f"Saved visualizations to {output_path}")
            
            # Cache result
            self.gee.save_to_cache(cache_key, result)
            
            logger.info(
                f"Area {area_id}: NDVI change = {ndvi_change_percent:.2f}%, "
                f"Violation = {violation_detected}, Affected area = {affected_area_hectares:.2f} ha"
            )
            
            return result
            
        except Exception as e:
            logger.error(f"Error analyzing area {area_id}: {e}")
            return self._create_error_result(area_id, str(e))
    
    def _create_error_result(self, area_id: str, error_msg: str) -> Dict:
        """Create error result dictionary"""
        return {
            'area_id': area_id,
            'error': error_msg,
            'violation_detected': None
        }
    
    def analyze_multiple_areas(
        self,
        areas_csv: str,
        baseline_date: str,
        current_date: Optional[str] = None,
        buffer_meters: int = DEFAULT_BUFFER_METERS,
        output_dir: str = './esg_compliance_results'
    ) -> Dict:
        """
        Analyze multiple industrial areas from CSV
        
        Args:
            areas_csv: Path to CSV with columns: id, industrial_area, wkt
            baseline_date: Baseline date (YYYY-MM-DD)
            current_date: Current date (defaults to today)
            buffer_meters: Buffer distance (default: 500m)
            output_dir: Output directory
            
        Returns:
            Summary statistics
        """
        import pandas as pd
        from shapely import wkt
        
        # Read CSV
        df = pd.read_csv(areas_csv)
        
        results = []
        
        for _, row in df.iterrows():
            # Parse WKT polygon
            polygon = wkt.loads(row['wkt'])
            coords = list(polygon.exterior.coords)
            
            # Analyze area
            result = self.analyze_industrial_area(
                area_id=str(row['id']),
                area_name=row['industrial_area'],
                polygon_coords=coords,
                baseline_date=baseline_date,
                current_date=current_date,
                buffer_meters=buffer_meters,
                output_dir=output_dir
            )
            
            results.append(result)
        
        # Generate summary
        summary = self._generate_summary(results, output_dir)
        
        return summary
    
    def _generate_summary(self, results: List[Dict], output_dir: str) -> Dict:
        """Generate summary report"""
        import pandas as pd
        
        output_path = Path(output_dir)
        output_path.mkdir(parents=True, exist_ok=True)
        
        # Create DataFrame
        df = pd.DataFrame(results)
        
        # Save detailed report
        csv_file = output_path / 'esg_compliance_report.csv'
        df.to_csv(csv_file, index=False)
        logger.info(f"Saved detailed report to {csv_file}")
        
        # Calculate summary
        total_areas = len(results)
        violations = len([r for r in results if r.get('violation_detected') == True])
        total_affected_area = sum(r.get('affected_area_hectares', 0) for r in results)
        
        valid_results = [r for r in results if 'ndvi_change_percent' in r]
        avg_ndvi_change = sum(r['ndvi_change_percent'] for r in valid_results) / len(valid_results) if valid_results else 0
        
        summary = {
            'total_areas_analyzed': total_areas,
            'violations_detected': violations,
            'violation_rate': round(violations / total_areas * 100, 2) if total_areas > 0 else 0,
            'total_affected_area_hectares': round(total_affected_area, 2),
            'average_ndvi_change_percent': round(avg_ndvi_change, 2),
            'output_files': {
                'detailed_report': str(csv_file)
            }
        }
        
        # Save summary
        summary_file = output_path / 'summary.json'
        with open(summary_file, 'w') as f:
            json.dump(summary, f, indent=2)
        
        # Print summary
        print("\n" + "="*60)
        print("ESG COMPLIANCE MONITORING SUMMARY")
        print("="*60)
        print(f"Total Areas Analyzed:     {total_areas}")
        print(f"Violations Detected:      {violations} ({summary['violation_rate']}%)")
        print(f"Total Affected Area:      {total_affected_area:.2f} hectares")
        print(f"Avg NDVI Change:          {avg_ndvi_change:.2f}%")
        print("="*60)
        print(f"\nOutputs saved to: {output_path}")
        print("="*60 + "\n")
        
        return summary


# CLI interface
if __name__ == "__main__":
    import argparse
    
    parser = argparse.ArgumentParser(
        description="ESG Compliance Monitoring using Google Earth Engine"
    )
    parser.add_argument(
        '--area-id',
        help='Industrial area ID (for single area analysis)'
    )
    parser.add_argument(
        '--csv',
        help='Path to CSV file with industrial areas (for batch analysis)'
    )
    parser.add_argument(
        '--baseline',
        required=True,
        help='Baseline date (YYYY-MM-DD), e.g., 2025-02-01'
    )
    parser.add_argument(
        '--current',
        help='Current date (YYYY-MM-DD), defaults to today'
    )
    parser.add_argument(
        '--buffer',
        type=int,
        default=500,
        help='Buffer distance in meters (default: 500)'
    )
    parser.add_argument(
        '--output',
        default='./esg_compliance_results',
        help='Output directory'
    )
    
    args = parser.parse_args()
    
    # Configure logging
    logging.basicConfig(
        level=logging.INFO,
        format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
    )
    
    monitor = ESGComplianceMonitor()
    
    if args.csv:
        # Batch analysis
        summary = monitor.analyze_multiple_areas(
            areas_csv=args.csv,
            baseline_date=args.baseline,
            current_date=args.current,
            buffer_meters=args.buffer,
            output_dir=args.output
        )
    elif args.area_id:
        print("Single area analysis requires polygon coordinates.")
        print("Please use --csv for batch analysis from CSV file.")
    else:
        parser.print_help()
