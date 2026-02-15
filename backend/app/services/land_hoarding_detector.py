"""
Land Hoarding & Violation Detection Module
Uses NDBI (Normalized Difference Built-Up Index) to detect construction activity
Identifies plots that remain barren despite being allotted
"""

import pandas as pd
import logging
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Tuple
from pathlib import Path
import json
from concurrent.futures import ThreadPoolExecutor, as_completed
from tqdm import tqdm
import ee

from app.services.gee_service import get_gee_service, GEEService

logger = logging.getLogger(__name__)


class LandHoardingDetector:
    """Detects land hoarding violations using satellite imagery analysis"""
    
    # Classification thresholds
    THRESHOLD_HIGH_PROGRESS = 0.15  # NDBI increase > 0.15 = significant construction
    THRESHOLD_MODERATE = 0.05       # NDBI increase 0.05-0.15 = some activity
    
    # Color codes for visualization
    COLOR_VIOLATION = '#FF0000'      # Red - No construction (violation)
    COLOR_MODERATE = '#FFFF00'       # Yellow - Moderate activity
    COLOR_PROGRESS = '#00FF00'       # Green - Significant progress
    
    def __init__(self, gee_service: Optional[GEEService] = None):
        """
        Initialize land hoarding detector
        
        Args:
            gee_service: GEE service instance (creates new if None)
        """
        self.gee = gee_service or get_gee_service()
        
    def analyze_plot(
        self,
        plot_id: str,
        lat: float,
        lon: float,
        allotment_date: str,
        current_date: Optional[str] = None,
        buffer_meters: int = 100
    ) -> Dict:
        """
        Analyze a single plot for construction activity
        
        Args:
            plot_id: Unique plot identifier
            lat: Latitude
            lon: Longitude
            allotment_date: Date of allotment (YYYY-MM-DD)
            current_date: Current date for comparison (defaults to today)
            buffer_meters: Buffer around plot center (default: 100m)
            
        Returns:
            Dictionary with analysis results
        """
        if current_date is None:
            current_date = datetime.now().strftime('%Y-%m-%d')
        
        # Create cache key
        cache_key = f"land_hoarding_{plot_id}_{allotment_date}_{current_date}"
        
        # Check cache
        cached = self.gee.get_from_cache(cache_key)
        if cached:
            logger.info(f"Using cached results for plot {plot_id}")
            return cached
        
        try:
            # Create region of interest
            roi = self.gee.create_point_roi(lat, lon, buffer_meters)
            
            # Get baseline imagery (around allotment date)
            baseline_start, baseline_end = self.gee.get_date_range_with_buffer(
                allotment_date, buffer_days=15
            )
            baseline_image = self.gee.get_sentinel2_image(
                roi, baseline_start, baseline_end
            )
            
            if baseline_image is None:
                logger.warning(f"No baseline imagery for plot {plot_id}")
                return self._create_error_result(plot_id, "No baseline imagery available")
            
            # Get current imagery
            current_start, current_end = self.gee.get_date_range_with_buffer(
                current_date, buffer_days=15
            )
            current_image = self.gee.get_sentinel2_image(
                roi, current_start, current_end
            )
            
            if current_image is None:
                logger.warning(f"No current imagery for plot {plot_id}")
                return self._create_error_result(plot_id, "No current imagery available")
            
            # Calculate NDBI for both periods
            baseline_ndbi = self.gee.calculate_ndbi(baseline_image)
            current_ndbi = self.gee.calculate_ndbi(current_image)
            
            # Get statistics
            baseline_stats = self.gee.get_ndbi_statistics(baseline_ndbi, roi)
            current_stats = self.gee.get_ndbi_statistics(current_ndbi, roi)
            
            # Calculate change
            ndbi_change = current_stats['mean'] - baseline_stats['mean']
            
            # Classify violation status
            violation_status, color = self._classify_violation(ndbi_change)
            
            # Calculate days since allotment
            allotment_dt = datetime.strptime(allotment_date, '%Y-%m-%d')
            current_dt = datetime.strptime(current_date, '%Y-%m-%d')
            days_since_allotment = (current_dt - allotment_dt).days
            
            result = {
                'plot_id': plot_id,
                'lat': lat,
                'lon': lon,
                'allotment_date': allotment_date,
                'analysis_date': current_date,
                'days_since_allotment': days_since_allotment,
                'baseline_ndbi_mean': round(baseline_stats['mean'], 4),
                'baseline_ndbi_median': round(baseline_stats['median'], 4),
                'current_ndbi_mean': round(current_stats['mean'], 4),
                'current_ndbi_median': round(current_stats['median'], 4),
                'ndbi_change': round(ndbi_change, 4),
                'violation_status': violation_status,
                'color': color,
                'imagery_dates': {
                    'baseline_start': baseline_start,
                    'baseline_end': baseline_end,
                    'current_start': current_start,
                    'current_end': current_end
                }
            }
            
            # Cache result
            self.gee.save_to_cache(cache_key, result)
            
            logger.info(f"Plot {plot_id}: NDBI change = {ndbi_change:.4f}, Status = {violation_status}")
            
            return result
            
        except Exception as e:
            logger.error(f"Error analyzing plot {plot_id}: {e}")
            return self._create_error_result(plot_id, str(e))
    
    def _classify_violation(self, ndbi_change: float) -> Tuple[str, str]:
        """
        Classify violation status based on NDBI change
        
        Args:
            ndbi_change: Change in NDBI (current - baseline)
            
        Returns:
            Tuple of (status_text, color_code)
        """
        if ndbi_change >= self.THRESHOLD_HIGH_PROGRESS:
            return ("COMPLIANT - Significant Construction", self.COLOR_PROGRESS)
        elif ndbi_change >= self.THRESHOLD_MODERATE:
            return ("MODERATE - Some Activity", self.COLOR_MODERATE)
        else:
            return ("VIOLATION - No Construction Activity", self.COLOR_VIOLATION)
    
    def _create_error_result(self, plot_id: str, error_msg: str) -> Dict:
        """Create error result dictionary"""
        return {
            'plot_id': plot_id,
            'error': error_msg,
            'violation_status': 'ERROR',
            'color': '#808080'  # Gray for errors
        }
    
    def analyze_csv(
        self,
        csv_path: str,
        output_dir: str,
        max_workers: int = 3,
        status_filter: Optional[str] = "Allotted"
    ) -> Dict:
        """
        Analyze multiple plots from CSV file
        
        Args:
            csv_path: Path to CSV file with columns: id, centroid_lat, centroid_lon, 
                     allotment_date, status
            output_dir: Directory for output files
            max_workers: Number of parallel workers (default: 3 for i7-13620H)
            status_filter: Only analyze plots with this status (default: "Allotted")
            
        Returns:
            Dictionary with summary statistics and output paths
        """
        # Read CSV
        df = pd.read_csv(csv_path)
        
        # Validate required columns
        required_cols = ['id', 'centroid_lat', 'centroid_lon']
        missing_cols = [col for col in required_cols if col not in df.columns]
        if missing_cols:
            raise ValueError(f"CSV missing required columns: {missing_cols}")
        
        # Add allotment_date if not present (use default)
        if 'allotment_date' not in df.columns:
            logger.warning("No 'allotment_date' column, using 2025-02-01 as default")
            df['allotment_date'] = '2025-02-01'
        
        # Filter by status if specified
        if status_filter and 'status' in df.columns:
            df = df[df['status'] == status_filter]
            logger.info(f"Filtered to {len(df)} plots with status '{status_filter}'")
        
        # Create output directory
        output_path = Path(output_dir)
        output_path.mkdir(parents=True, exist_ok=True)
        
        # Analyze plots in parallel
        results = []
        
        with ThreadPoolExecutor(max_workers=max_workers) as executor:
            # Submit all tasks
            futures = {}
            for _, row in df.iterrows():
                future = executor.submit(
                    self.analyze_plot,
                    plot_id=str(row['id']),
                    lat=float(row['centroid_lat']),
                    lon=float(row['centroid_lon']),
                    allotment_date=str(row.get('allotment_date', '2025-02-01'))
                )
                futures[future] = row['id']
            
            # Collect results with progress bar
            with tqdm(total=len(futures), desc="Analyzing plots") as pbar:
                for future in as_completed(futures):
                    result = future.result()
                    results.append(result)
                    pbar.update(1)
        
        # Generate outputs
        summary = self._generate_outputs(results, output_path)
        
        return summary
    
    def _generate_outputs(self, results: List[Dict], output_path: Path) -> Dict:
        """
        Generate output files from analysis results
        
        Args:
            results: List of analysis results
            output_path: Output directory
            
        Returns:
            Summary statistics
        """
        # Create DataFrame
        df = pd.DataFrame(results)
        
        # Save detailed CSV report
        csv_file = output_path / 'land_hoarding_report.csv'
        df.to_csv(csv_file, index=False)
        logger.info(f"Saved detailed report to {csv_file}")
        
        # Generate GeoJSON for heatmap
        geojson = self._create_geojson(results)
        geojson_file = output_path / 'land_hoarding_heatmap.geojson'
        with open(geojson_file, 'w') as f:
            json.dump(geojson, f, indent=2)
        logger.info(f"Saved heatmap GeoJSON to {geojson_file}")
        
        # Calculate summary statistics
        total_plots = len(results)
        violations = len([r for r in results if 'VIOLATION' in r.get('violation_status', '')])
        moderate = len([r for r in results if 'MODERATE' in r.get('violation_status', '')])
        compliant = len([r for r in results if 'COMPLIANT' in r.get('violation_status', '')])
        errors = len([r for r in results if 'error' in r])
        
        # Calculate average NDBI change
        valid_results = [r for r in results if 'ndbi_change' in r]
        avg_ndbi_change = sum(r['ndbi_change'] for r in valid_results) / len(valid_results) if valid_results else 0
        
        summary = {
            'total_plots_analyzed': total_plots,
            'violations_detected': violations,
            'moderate_activity': moderate,
            'compliant_plots': compliant,
            'errors': errors,
            'violation_rate': round(violations / total_plots * 100, 2) if total_plots > 0 else 0,
            'average_ndbi_change': round(avg_ndbi_change, 4),
            'output_files': {
                'detailed_report': str(csv_file),
                'heatmap_geojson': str(geojson_file)
            }
        }
        
        # Save summary
        summary_file = output_path / 'summary.json'
        with open(summary_file, 'w') as f:
            json.dump(summary, f, indent=2)
        logger.info(f"Saved summary to {summary_file}")
        
        # Print summary
        print("\n" + "="*60)
        print("LAND HOARDING DETECTION SUMMARY")
        print("="*60)
        print(f"Total Plots Analyzed: {total_plots}")
        print(f"Violations Detected:  {violations} ({summary['violation_rate']}%)")
        print(f"Moderate Activity:    {moderate}")
        print(f"Compliant Plots:      {compliant}")
        print(f"Errors:               {errors}")
        print(f"Avg NDBI Change:      {avg_ndbi_change:.4f}")
        print("="*60)
        print(f"\nOutputs saved to: {output_path}")
        print(f"  - Detailed Report: {csv_file.name}")
        print(f"  - Heatmap GeoJSON: {geojson_file.name}")
        print(f"  - Summary:         {summary_file.name}")
        print("="*60 + "\n")
        
        return summary
    
    def _create_geojson(self, results: List[Dict]) -> Dict:
        """
        Create GeoJSON FeatureCollection for heatmap visualization
        
        Args:
            results: List of analysis results
            
        Returns:
            GeoJSON dictionary
        """
        features = []
        
        for result in results:
            if 'error' in result or 'lat' not in result:
                continue
            
            feature = {
                'type': 'Feature',
                'geometry': {
                    'type': 'Point',
                    'coordinates': [result['lon'], result['lat']]
                },
                'properties': {
                    'plot_id': result['plot_id'],
                    'violation_status': result['violation_status'],
                    'ndbi_change': result.get('ndbi_change', 0),
                    'days_since_allotment': result.get('days_since_allotment', 0),
                    'color': result['color'],
                    'baseline_ndbi': result.get('baseline_ndbi_mean', 0),
                    'current_ndbi': result.get('current_ndbi_mean', 0)
                }
            }
            
            features.append(feature)
        
        geojson = {
            'type': 'FeatureCollection',
            'features': features
        }
        
        return geojson


# CLI interface for standalone usage
if __name__ == "__main__":
    import argparse
    
    parser = argparse.ArgumentParser(
        description="Land Hoarding Detection using Google Earth Engine"
    )
    parser.add_argument(
        '--csv',
        required=True,
        help='Path to CSV file with plot coordinates'
    )
    parser.add_argument(
        '--output',
        default='./land_hoarding_results',
        help='Output directory (default: ./land_hoarding_results)'
    )
    parser.add_argument(
        '--workers',
        type=int,
        default=3,
        help='Number of parallel workers (default: 3)'
    )
    parser.add_argument(
        '--status',
        default='Allotted',
        help='Filter plots by status (default: Allotted)'
    )
    
    args = parser.parse_args()
    
    # Configure logging
    logging.basicConfig(
        level=logging.INFO,
        format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
    )
    
    # Run analysis
    detector = LandHoardingDetector()
    summary = detector.analyze_csv(
        csv_path=args.csv,
        output_dir=args.output,
        max_workers=args.workers,
        status_filter=args.status
    )
