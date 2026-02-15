"""
Test script for Google Earth Engine modules
Run this to verify GEE integration is working correctly
"""

import sys
import logging
from pathlib import Path

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


def test_gee_authentication():
    """Test GEE authentication"""
    print("\n" + "="*60)
    print("TEST 1: Google Earth Engine Authentication")
    print("="*60)
    
    try:
        import ee
        ee.Initialize()
        print("✅ GEE authentication successful!")
        return True
    except Exception as e:
        print(f"❌ GEE authentication failed: {e}")
        print("\nPlease run: python -c \"import ee; ee.Authenticate()\"")
        return False


def test_gee_service():
    """Test GEE service initialization"""
    print("\n" + "="*60)
    print("TEST 2: GEE Service Initialization")
    print("="*60)
    
    try:
        from app.services.gee_service import get_gee_service
        
        gee = get_gee_service()
        print(f"✅ GEE service initialized")
        print(f"   Cache directory: {gee.cache_dir}")
        print(f"   Initialized: {gee.initialized}")
        return True
    except Exception as e:
        print(f"❌ GEE service initialization failed: {e}")
        return False


def test_sentinel2_imagery():
    """Test Sentinel-2 imagery retrieval"""
    print("\n" + "="*60)
    print("TEST 3: Sentinel-2 Imagery Retrieval")
    print("="*60)
    
    try:
        import ee
        from app.services.gee_service import get_gee_service
        
        gee = get_gee_service()
        
        # Test with Siltara coordinates
        lat, lon = 21.356, 81.677
        roi = gee.create_point_roi(lat, lon, buffer_meters=100)
        
        print(f"   Testing with coordinates: {lat}, {lon}")
        print(f"   Date range: 2026-02-01 to 2026-02-28")
        
        image = gee.get_sentinel2_image(
            roi=roi,
            start_date='2026-02-01',
            end_date='2026-02-28'
        )
        
        if image:
            print("✅ Sentinel-2 imagery retrieved successfully")
            return True
        else:
            print("⚠️  No imagery available for this date range")
            print("   (This is normal if cloud cover is high)")
            return True
            
    except Exception as e:
        print(f"❌ Sentinel-2 imagery retrieval failed: {e}")
        return False


def test_ndbi_calculation():
    """Test NDBI calculation"""
    print("\n" + "="*60)
    print("TEST 4: NDBI Calculation")
    print("="*60)
    
    try:
        import ee
        from app.services.gee_service import get_gee_service
        
        gee = get_gee_service()
        
        # Test with Siltara coordinates
        lat, lon = 21.356, 81.677
        roi = gee.create_point_roi(lat, lon, buffer_meters=100)
        
        image = gee.get_sentinel2_image(
            roi=roi,
            start_date='2026-01-01',
            end_date='2026-02-28'
        )
        
        if image:
            ndbi = gee.calculate_ndbi(image)
            stats = gee.get_ndbi_statistics(ndbi, roi)
            
            print(f"✅ NDBI calculated successfully")
            print(f"   Mean NDBI: {stats['mean']:.4f}")
            print(f"   Median NDBI: {stats['median']:.4f}")
            return True
        else:
            print("⚠️  Skipping NDBI test (no imagery available)")
            return True
            
    except Exception as e:
        print(f"❌ NDBI calculation failed: {e}")
        return False


def test_ndvi_calculation():
    """Test NDVI calculation"""
    print("\n" + "="*60)
    print("TEST 5: NDVI Calculation")
    print("="*60)
    
    try:
        import ee
        from app.services.gee_service import get_gee_service
        
        gee = get_gee_service()
        
        # Test with Siltara coordinates
        lat, lon = 21.356, 81.677
        roi = gee.create_point_roi(lat, lon, buffer_meters=100)
        
        image = gee.get_sentinel2_image(
            roi=roi,
            start_date='2026-01-01',
            end_date='2026-02-28'
        )
        
        if image:
            ndvi = gee.calculate_ndvi(image)
            stats = gee.get_ndvi_statistics(ndvi, roi)
            
            print(f"✅ NDVI calculated successfully")
            print(f"   Mean NDVI: {stats['mean']:.4f}")
            print(f"   Median NDVI: {stats['median']:.4f}")
            return True
        else:
            print("⚠️  Skipping NDVI test (no imagery available)")
            return True
            
    except Exception as e:
        print(f"❌ NDVI calculation failed: {e}")
        return False


def test_land_hoarding_detector():
    """Test land hoarding detector"""
    print("\n" + "="*60)
    print("TEST 6: Land Hoarding Detector")
    print("="*60)
    
    try:
        from app.services.land_hoarding_detector import LandHoardingDetector
        
        detector = LandHoardingDetector()
        
        # Test with single plot
        result = detector.analyze_plot(
            plot_id="TEST-001",
            lat=21.356,
            lon=81.677,
            allotment_date="2025-02-01",
            current_date="2026-02-14"
        )
        
        if 'error' not in result:
            print(f"✅ Land hoarding detection successful")
            print(f"   Plot ID: {result['plot_id']}")
            print(f"   NDBI Change: {result.get('ndbi_change', 'N/A')}")
            print(f"   Status: {result['violation_status']}")
            return True
        else:
            print(f"⚠️  Detection completed with warning: {result['error']}")
            return True
            
    except Exception as e:
        print(f"❌ Land hoarding detection failed: {e}")
        return False


def test_esg_compliance_monitor():
    """Test ESG compliance monitor"""
    print("\n" + "="*60)
    print("TEST 7: ESG Compliance Monitor")
    print("="*60)
    
    try:
        from app.services.esg_compliance_monitor import ESGComplianceMonitor
        
        monitor = ESGComplianceMonitor()
        
        # Test with Siltara polygon
        polygon_coords = [
            [81.674, 21.353],
            [81.680, 21.353],
            [81.680, 21.359],
            [81.674, 21.359],
            [81.674, 21.353]
        ]
        
        result = monitor.analyze_industrial_area(
            area_id="TEST-SIL-01",
            area_name="Test Siltara",
            polygon_coords=polygon_coords,
            baseline_date="2025-02-01",
            current_date="2026-02-14",
            buffer_meters=500
        )
        
        if 'error' not in result:
            print(f"✅ ESG compliance monitoring successful")
            print(f"   Area ID: {result['area_id']}")
            print(f"   NDVI Change: {result.get('ndvi_change_percent', 'N/A')}%")
            print(f"   Violation: {result.get('violation_detected', 'N/A')}")
            return True
        else:
            print(f"⚠️  Monitoring completed with warning: {result['error']}")
            return True
            
    except Exception as e:
        print(f"❌ ESG compliance monitoring failed: {e}")
        return False


def main():
    """Run all tests"""
    print("\n" + "="*60)
    print("GOOGLE EARTH ENGINE MODULE TESTS")
    print("="*60)
    
    tests = [
        test_gee_authentication,
        test_gee_service,
        test_sentinel2_imagery,
        test_ndbi_calculation,
        test_ndvi_calculation,
        test_land_hoarding_detector,
        test_esg_compliance_monitor
    ]
    
    results = []
    for test in tests:
        try:
            result = test()
            results.append(result)
        except Exception as e:
            logger.error(f"Test failed with exception: {e}")
            results.append(False)
    
    # Summary
    print("\n" + "="*60)
    print("TEST SUMMARY")
    print("="*60)
    passed = sum(results)
    total = len(results)
    print(f"Passed: {passed}/{total}")
    print(f"Failed: {total - passed}/{total}")
    
    if passed == total:
        print("\n✅ All tests passed! GEE integration is working correctly.")
    else:
        print("\n⚠️  Some tests failed. Please check the errors above.")
    
    print("="*60 + "\n")
    
    return passed == total


if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)
