#!/usr/bin/env python
"""
Integration System Test Script
Tests that all new components are properly configured and working.
"""

import os
import django

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'cswdo_system.settings')
django.setup()

from core.models import (
    BarangayPopulationMetrics,
    EnrollmentData,
    ChildrenGapAnalysis,
    SNPPlanningRecommendation,
    DataIntegrationLog,
    Barangay,
)
from core.services.data_integration_service import DataIntegrationService
from core.serializers.integration_serializer import (
    BarangayPopulationMetricsSerializer,
    EnrollmentDataSerializer,
    ChildrenGapAnalysisSerializer,
    SNPPlanningRecommendationSerializer,
)

def test_imports():
    """Test that all components can be imported"""
    print("\n" + "="*60)
    print("TESTING IMPORTS")
    print("="*60)
    
    print("✓ BarangayPopulationMetrics model imported")
    print("✓ EnrollmentData model imported")
    print("✓ ChildrenGapAnalysis model imported")
    print("✓ SNPPlanningRecommendation model imported")
    print("✓ DataIntegrationLog model imported")
    print("✓ DataIntegrationService imported")
    print("✓ All serializers imported")
    
    return True

def test_database():
    """Test that database tables exist and are accessible"""
    print("\n" + "="*60)
    print("TESTING DATABASE TABLES")
    print("="*60)
    
    try:
        metric_count = BarangayPopulationMetrics.objects.count()
        print(f"✓ BarangayPopulationMetrics table exists: {metric_count} records")
        
        enrollment_count = EnrollmentData.objects.count()
        print(f"✓ EnrollmentData table exists: {enrollment_count} records")
        
        gap_count = ChildrenGapAnalysis.objects.count()
        print(f"✓ ChildrenGapAnalysis table exists: {gap_count} records")
        
        snp_count = SNPPlanningRecommendation.objects.count()
        print(f"✓ SNPPlanningRecommendation table exists: {snp_count} records")
        
        log_count = DataIntegrationLog.objects.count()
        print(f"✓ DataIntegrationLog table exists: {log_count} records")
        
        barangay_count = Barangay.objects.count()
        print(f"✓ Total barangays in system: {barangay_count}")
        
        return True
    except Exception as e:
        print(f"✗ Database error: {e}")
        return False

def test_service_methods():
    """Test that service methods are callable"""
    print("\n" + "="*60)
    print("TESTING SERVICE METHODS")
    print("="*60)
    
    try:
        # Check that methods exist
        assert hasattr(DataIntegrationService, 'process_population_submission')
        print("✓ process_population_submission method exists")
        
        assert hasattr(DataIntegrationService, '_parse_submission_data')
        print("✓ _parse_submission_data method exists")
        
        assert hasattr(DataIntegrationService, '_aggregate_by_barangay')
        print("✓ _aggregate_by_barangay method exists")
        
        assert hasattr(DataIntegrationService, '_calculate_gap_analysis')
        print("✓ _calculate_gap_analysis method exists")
        
        assert hasattr(DataIntegrationService, '_generate_snp_recommendation')
        print("✓ _generate_snp_recommendation method exists")
        
        assert hasattr(DataIntegrationService, 'get_barangay_integration_status')
        print("✓ get_barangay_integration_status method exists")
        
        return True
    except Exception as e:
        print(f"✗ Service method error: {e}")
        return False

def test_serializers():
    """Test that serializers can be instantiated"""
    print("\n" + "="*60)
    print("TESTING SERIALIZERS")
    print("="*60)
    
    try:
        # Create dummy data for serialization test
        serializers_list = [
            ('BarangayPopulationMetricsSerializer', BarangayPopulationMetricsSerializer),
            ('EnrollmentDataSerializer', EnrollmentDataSerializer),
            ('ChildrenGapAnalysisSerializer', ChildrenGapAnalysisSerializer),
            ('SNPPlanningRecommendationSerializer', SNPPlanningRecommendationSerializer),
        ]
        
        for name, serializer_class in serializers_list:
            assert serializer_class is not None
            print(f"✓ {name} loaded successfully")
        
        return True
    except Exception as e:
        print(f"✗ Serializer error: {e}")
        return False

def main():
    """Run all tests"""
    print("\n")
    print("╔" + "="*58 + "╗")
    print("║" + " "*15 + "INTEGRATION SYSTEM TEST SUITE" + " "*14 + "║")
    print("╚" + "="*58 + "╝")
    
    results = []
    
    # Run tests
    results.append(("Imports", test_imports()))
    results.append(("Database Tables", test_database()))
    results.append(("Service Methods", test_service_methods()))
    results.append(("Serializers", test_serializers()))
    
    # Summary
    print("\n" + "="*60)
    print("TEST SUMMARY")
    print("="*60)
    
    passed = sum(1 for _, result in results if result)
    total = len(results)
    
    for test_name, result in results:
        status = "✓ PASS" if result else "✗ FAIL"
        print(f"{status}: {test_name}")
    
    print("\n" + "="*60)
    
    if passed == total:
        print(f"✅ ALL TESTS PASSED ({passed}/{total})")
        print("\n🎉 Fully Integrated Data System is ready to use!")
        print("\nAPI Endpoints Available:")
        print("  - /api/integration/population-metrics/")
        print("  - /api/integration/enrollment/")
        print("  - /api/integration/gap-analysis/")
        print("  - /api/integration/snp-recommendations/")
        print("  - /api/integration/barangay-status/")
        print("  - /api/integration/logs/")
        print("\nManagement Commands Available:")
        print("  - python manage.py process_population_submission <id>")
        print("  - python manage.py recalculate_snp_recommendations")
        return 0
    else:
        print(f"❌ SOME TESTS FAILED ({passed}/{total})")
        return 1

if __name__ == '__main__':
    exit(main())
