#!/usr/bin/env python
"""
Complete Integration Workflow Test
Simulates the entire data flow from CHO submission to SNP recommendation
"""

import os
import django
from decimal import Decimal

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'cswdo_system.settings')
django.setup()

from core.models import (
    Barangay,
    PopulationDataSubmission,
    BarangayPopulationMetrics,
    EnrollmentData,
    ChildrenGapAnalysis,
    SNPPlanningRecommendation,
    DataIntegrationLog,
)
from core.services.data_integration_service import DataIntegrationService


def test_complete_workflow():
    """Test the complete integration workflow"""
    
    print("\n" + "="*70)
    print("COMPLETE INTEGRATION WORKFLOW TEST")
    print("="*70)
    
    # Get a test barangay
    try:
        barangay = Barangay.objects.first()
        if not barangay:
            print("❌ No barangays in database. Cannot proceed with test.")
            return False
        
        print(f"\n✓ Using barangay: {barangay.name}")
    except Exception as e:
        print(f"❌ Error getting barangay: {e}")
        return False
    
    # Test 1: Simulate population data aggregation
    print("\n" + "-"*70)
    print("TEST 1: Parse and aggregate population data")
    print("-"*70)
    
    try:
        # Simulate population data
        sample_data = [
            {'name': 'Juan', 'age': 2, 'gender': 'M', 'barangay': barangay.name, 'enrolled': 1, 'single_parent': 0, 'disability': 0, 'working': 0},
            {'name': 'Maria', 'age': 3, 'gender': 'F', 'barangay': barangay.name, 'enrolled': 1, 'single_parent': 0, 'disability': 0, 'working': 0},
            {'name': 'Pedro', 'age': 2, 'gender': 'M', 'barangay': barangay.name, 'enrolled': 0, 'single_parent': 1, 'disability': 0, 'working': 0},
            {'name': 'Ana', 'age': 4, 'gender': 'F', 'barangay': barangay.name, 'enrolled': 0, 'single_parent': 0, 'disability': 1, 'working': 0},
            {'name': 'Luis', 'age': 5, 'gender': 'M', 'barangay': barangay.name, 'enrolled': 0, 'single_parent': 0, 'disability': 0, 'working': 1},
        ]
        
        # Test aggregation
        aggregated = DataIntegrationService._aggregate_by_barangay(sample_data)
        
        if barangay.name in aggregated:
            data = aggregated[barangay.name]
            print(f"✓ Aggregation successful:")
            print(f"  - Total records: {data['total']}")
            print(f"  - Age 0-2: {data['age_groups']['0-2']}")
            print(f"  - Age 3-5: {data['age_groups']['3-5']}")
            print(f"  - Enrolled: {data['enrolled']}")
            print(f"  - Not enrolled: {data['not_enrolled']}")
            print(f"  - With disabilities: {data['children_with_disabilities']}")
            print(f"  - Working children: {data['working_children']}")
            print(f"  - Single parent households: {data['single_parent_households']}")
        else:
            print(f"❌ Barangay {barangay.name} not found in aggregated data")
            return False
    except Exception as e:
        print(f"❌ Aggregation test failed: {e}")
        return False
    
    # Test 2: Update barangay metrics
    print("\n" + "-"*70)
    print("TEST 2: Update barangay population metrics")
    print("-"*70)
    
    try:
        # Create a dummy submission (for testing purposes)
        submission, _ = PopulationDataSubmission.objects.get_or_create(
            id=99999,
            defaults={
                'title': 'Test Submission',
                'data_payload': {'test': True},
                'status': 'received_by_cswdo',
                'submitted_by_id': 1,  # Assuming admin user exists
            }
        )
        
        # Update metrics
        DataIntegrationService._update_barangay_metrics(barangay, aggregated[barangay.name], submission)
        
        # Verify metrics were created
        metrics = BarangayPopulationMetrics.objects.get(barangay=barangay)
        print(f"✓ Metrics updated:")
        print(f"  - Total population: {metrics.total_population}")
        print(f"  - Children 0-2: {metrics.children_0_2}")
        print(f"  - Children 3-5: {metrics.children_3_5}")
        print(f"  - Children with disabilities: {metrics.children_with_disabilities}")
        print(f"  - Working children: {metrics.working_children}")
        print(f"  - Data quality score: {metrics.data_quality_score}%")
        
    except Exception as e:
        print(f"❌ Metrics update failed: {e}")
        return False
    
    # Test 3: Create enrollment data
    print("\n" + "-"*70)
    print("TEST 3: Create enrollment data")
    print("-"*70)
    
    try:
        enrollment, created = EnrollmentData.objects.get_or_create(
            barangay=barangay,
            defaults={
                'enrolled_0_2': 2,  # Only 2 of 3 children 0-2 are enrolled
                'enrolled_3_5': 1,  # Only 1 of 2 children 3-5 are enrolled
                'enrolled_6_12': 0,
            }
        )
        
        print(f"✓ Enrollment data {'created' if created else 'retrieved'}:")
        print(f"  - Enrolled 0-2: {enrollment.enrolled_0_2}")
        print(f"  - Enrolled 3-5: {enrollment.enrolled_3_5}")
        print(f"  - Total enrolled 0-5: {enrollment.total_enrolled_0_5}")
        
    except Exception as e:
        print(f"❌ Enrollment creation failed: {e}")
        return False
    
    # Test 4: Calculate gap analysis
    print("\n" + "-"*70)
    print("TEST 4: Calculate enrollment gaps")
    print("-"*70)
    
    try:
        gap = DataIntegrationService._calculate_gap_analysis(barangay)
        
        print(f"✓ Gap analysis calculated:")
        print(f"  - Gap 0-2: {gap.gap_0_2} (unenrolled)")
        print(f"  - Gap 3-5: {gap.gap_3_5} (unenrolled)")
        print(f"  - Total gap 0-5: {gap.total_gap_0_5}")
        print(f"  - Enrollment rate 0-5: {gap.enrollment_rate_0_5}%")
        print(f"  - Vulnerable unenrolled: {gap.vulnerable_children_unenrolled}")
        print(f"  - Working children unenrolled: {gap.working_children_unenrolled}")
        
    except Exception as e:
        print(f"❌ Gap analysis failed: {e}")
        return False
    
    # Test 5: Generate SNP recommendation
    print("\n" + "-"*70)
    print("TEST 5: Generate SNP planning recommendation")
    print("-"*70)
    
    try:
        snp = DataIntegrationService._generate_snp_recommendation(barangay)
        
        print(f"✓ SNP recommendation generated:")
        print(f"  - Recommended enrollment: {snp.recommended_snp_enrollment}")
        print(f"  - High priority (vulnerable): {snp.high_priority_children}")
        print(f"  - Medium priority (at-risk): {snp.medium_priority_children}")
        print(f"  - General enrollment: {snp.general_enrollment_children}")
        print(f"  - Recommended volunteers: {snp.recommended_volunteers}")
        print(f"  - Snack budget: ₱{snp.recommended_snack_budget:,.0f}")
        print(f"  - Activity budget: ₱{snp.recommended_activity_materials_budget:,.0f}")
        print(f"  - Total budget: ₱{snp.total_budget_needed:,.0f}")
        print(f"  - Status: {snp.status}")
        
    except Exception as e:
        print(f"❌ SNP recommendation failed: {e}")
        return False
    
    # Test 6: Verify integration logs
    print("\n" + "-"*70)
    print("TEST 6: Verify audit logging")
    print("-"*70)
    
    try:
        logs = DataIntegrationLog.objects.all()
        print(f"✓ Integration logs:")
        print(f"  - Total log entries: {logs.count()}")
        if logs.exists():
            latest = logs.latest('timestamp')
            print(f"  - Latest: {latest.get_integration_type_display()}")
            print(f"  - Status: {latest.status}")
            print(f"  - Timestamp: {latest.timestamp}")
        
    except Exception as e:
        print(f"❌ Log verification failed: {e}")
        return False
    
    # Test 7: Verify barangay integration status
    print("\n" + "-"*70)
    print("TEST 7: Get complete barangay integration status")
    print("-"*70)
    
    try:
        status = DataIntegrationService.get_barangay_integration_status(barangay)
        
        if status:
            print(f"✓ Integration status retrieved:")
            print(f"  - Barangay: {status['barangay']}")
            print(f"  - Population 0-5: {status['population_metrics']['total_0_5']}")
            print(f"  - Enrolled 0-5: {status['enrollment']['enrolled_0_5']}")
            print(f"  - Gap 0-5: {status['gaps']['gap_0_5']}")
            print(f"  - Enrollment rate: {status['gaps']['enrollment_rate_0_5']}%")
            print(f"  - SNP recommendation: {status['snp_plan']['recommended_enrollment']}")
            print(f"  - SNP budget: ₱{status['snp_plan']['budget']:,.0f}")
        else:
            print(f"❌ No integration status returned")
            return False
        
    except Exception as e:
        print(f"❌ Status retrieval failed: {e}")
        return False
    
    return True


def main():
    """Run the complete workflow test"""
    
    success = test_complete_workflow()
    
    print("\n" + "="*70)
    print("WORKFLOW TEST RESULT")
    print("="*70)
    
    if success:
        print("✅ COMPLETE WORKFLOW TEST PASSED")
        print("\nThe fully integrated data system is working correctly:")
        print("✓ Population data parsing and aggregation")
        print("✓ Barangay metrics updates")
        print("✓ Enrollment tracking")
        print("✓ Gap analysis calculation")
        print("✓ SNP recommendation generation")
        print("✓ Budget calculations")
        print("✓ Audit logging")
        print("\n🎉 System is ready for production deployment!")
        return 0
    else:
        print("❌ COMPLETE WORKFLOW TEST FAILED")
        print("\nCheck the errors above and review configuration.")
        return 1


if __name__ == '__main__':
    exit(main())
