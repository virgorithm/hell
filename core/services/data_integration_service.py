"""
Data Integration Service
Orchestrates the connection between population data, enrollment data, and SNP planning.
Ensures that all departments work with synchronized, up-to-date data.
"""

import logging
from datetime import datetime
from decimal import Decimal
import math
from django.db import transaction
from django.utils import timezone

from core.models import (
    PopulationDataSubmission,
    Barangay,
    BarangayPopulationMetrics,
    EnrollmentData,
    ChildrenGapAnalysis,
    SNPPlanningRecommendation,
    DataIntegrationLog,
    CDC,
    Child,
    HealthNutrition,
    Report,
)

logger = logging.getLogger(__name__)


class DataIntegrationService:
    """
    Orchestrates data integration across the entire system.
    Ensures population data flows to all dependent systems automatically.
    """
    
    # Budget calculation constants (per child per year)
    SNACK_BUDGET_PER_CHILD = Decimal('2000.00')  # PHP
    ACTIVITY_BUDGET_PER_CHILD = Decimal('1500.00')  # PHP
    VOLUNTEER_SUPERVISION_BUDGET = Decimal('50000.00')  # PHP per 5 volunteers
    SESSIONS_PER_YEAR = 52 * 2  # 2 sessions per week, 52 weeks per year
    
    @staticmethod
    @transaction.atomic
    def process_population_submission(submission_id: int) -> dict:
        """
        Main entry point: Process a population submission and cascade updates
        through the entire system.
        
        This ensures that when CHO data reaches CSWDO, all connected systems
        are automatically updated with the latest information.
        """
        try:
            submission = PopulationDataSubmission.objects.get(id=submission_id)
            results = {
                'success': True,
                'processed_barangays': 0,
                'updated_metrics': 0,
                'generated_recommendations': 0,
                'errors': []
            }
            
            # Step 1: Parse population data
            parsed_data = DataIntegrationService._parse_submission_data(submission)
            if not parsed_data:
                logger.error(f"Failed to parse submission {submission_id}")
                return {'success': False, 'error': 'Could not parse submission data'}
            
            # Step 2: Aggregate data by barangay
            barangay_data = DataIntegrationService._aggregate_by_barangay(parsed_data)
            
            # Step 3: Update metrics for each barangay
            for barangay_name, data in barangay_data.items():
                try:
                    barangay = Barangay.objects.get(name=barangay_name)
                    DataIntegrationService._update_barangay_metrics(barangay, data, submission)
                    results['processed_barangays'] += 1
                    results['updated_metrics'] += 1
                except Barangay.DoesNotExist:
                    logger.warning(f"Barangay '{barangay_name}' not found in database")
                    results['errors'].append(f"Barangay '{barangay_name}' not found")
                except Exception as e:
                    logger.error(f"Error updating metrics for {barangay_name}: {str(e)}")
                    results['errors'].append(f"Error updating {barangay_name}: {str(e)}")
            
            # Step 4: Calculate enrollment gaps and generate SNP recommendations
            for barangay in Barangay.objects.all():
                try:
                    DataIntegrationService._calculate_gap_analysis(barangay)
                    DataIntegrationService._generate_snp_recommendation(barangay)
                    results['generated_recommendations'] += 1
                except Exception as e:
                    logger.error(f"Error generating SNP recommendation for {barangay.name}: {str(e)}")
                    results['errors'].append(f"SNP recommendation failed for {barangay.name}")
            
            # Step 5: Log the integration
            DataIntegrationService._log_integration(
                submission=submission,
                barangays_processed=results['processed_barangays'],
                status='success' if not results['errors'] else 'partial'
            )
            
            return results
            
        except Exception as e:
            logger.error(f"Error in process_population_submission: {str(e)}")
            return {'success': False, 'error': str(e)}
    
    @staticmethod
    def _parse_submission_data(submission: PopulationDataSubmission) -> list:
        """
        Parse population data from submission (CSV file or JSON payload).
        Returns list of records with standardized fields.
        """
        try:
            records = []
            
            # Try to load from data_payload first (JSON)
            if submission.data_payload:
                payload = submission.data_payload
                if isinstance(payload, dict):
                    # Could be {'rows': [...]} or {'data': [...]} format
                    for key in ['rows', 'records', 'data', 'items']:
                        if key in payload and isinstance(payload[key], list):
                            records = payload[key]
                            break
                elif isinstance(payload, list):
                    records = payload
            
            # If still no records and file exists, try to parse CSV
            if not records and submission.data_file:
                try:
                    import pandas as pd
                    df = pd.read_csv(submission.data_file.path)
                    records = df.to_dict('records')
                except Exception as e:
                    logger.warning(f"Could not parse CSV file: {e}")
            
            return records
            
        except Exception as e:
            logger.error(f"Error parsing submission data: {e}")
            return []
    
    @staticmethod
    def _aggregate_by_barangay(records: list) -> dict:
        """
        Group population records by barangay and calculate statistics.
        Returns dict: {barangay_name: {age_groups, demographics, ...}}
        """
        barangay_data = {}
        
        for record in records:
            # Extract key fields (handle various naming conventions)
            barangay = DataIntegrationService._extract_field(record, 'barangay')
            age = DataIntegrationService._extract_field(record, 'age')
            gender = DataIntegrationService._extract_field(record, 'gender')
            enrolled = DataIntegrationService._extract_field(record, 'enrolled')
            single_parent = DataIntegrationService._extract_field(record, 'single_parent')
            disability = DataIntegrationService._extract_field(record, 'disability')
            working = DataIntegrationService._extract_field(record, 'working')
            
            if not barangay or not age:
                continue
            
            if barangay not in barangay_data:
                barangay_data[barangay] = {
                    'total': 0,
                    'children_2_4': 0,
                    'age_groups': {
                        '0-2': 0, '3-5': 0, '6-12': 0, '13-17': 0, '18-64': 0, '65+': 0
                    },
                    'gender': {'male': 0, 'female': 0},
                    'single_parent_households': 0,
                    'children_with_disabilities': 0,
                    'working_children': 0,
                    'enrolled': 0,
                    'not_enrolled': 0,
                }
            
            # Count total
            barangay_data[barangay]['total'] += 1
            
            # Count by age group
            try:
                age_int = int(age)
                if age_int <= 2:
                    barangay_data[barangay]['age_groups']['0-2'] += 1
                elif age_int <= 5:
                    barangay_data[barangay]['age_groups']['3-5'] += 1
                elif age_int <= 12:
                    barangay_data[barangay]['age_groups']['6-12'] += 1
                elif age_int <= 17:
                    barangay_data[barangay]['age_groups']['13-17'] += 1
                elif age_int <= 64:
                    barangay_data[barangay]['age_groups']['18-64'] += 1
                else:
                    barangay_data[barangay]['age_groups']['65+'] += 1

                if 2 <= age_int <= 4:
                    barangay_data[barangay]['children_2_4'] += 1
            except (ValueError, TypeError):
                pass
            
            # Count gender
            if gender and gender.lower() in ['m', 'male', 'boy']:
                barangay_data[barangay]['gender']['male'] += 1
            elif gender and gender.lower() in ['f', 'female', 'girl']:
                barangay_data[barangay]['gender']['female'] += 1
            
            # Count special demographics
            if single_parent and DataIntegrationService._to_bool(single_parent):
                barangay_data[barangay]['single_parent_households'] += 1
            
            if disability and DataIntegrationService._to_bool(disability):
                barangay_data[barangay]['children_with_disabilities'] += 1
            
            if working and DataIntegrationService._to_bool(working):
                barangay_data[barangay]['working_children'] += 1
            
            # Count enrollment
            if enrolled and DataIntegrationService._to_bool(enrolled):
                barangay_data[barangay]['enrolled'] += 1
            else:
                barangay_data[barangay]['not_enrolled'] += 1
        
        return barangay_data
    
    @staticmethod
    def _extract_field(record: dict, field_name: str):
        """Extract a field value from record, handling various naming conventions."""
        # Define common aliases for each field
        aliases = {
            'barangay': ['barangay', 'brgy', 'barangay_name', 'village', 'sitio'],
            'age': ['age', 'edad', 'years_old', 'age_years'],
            'gender': ['gender', 'sex', 'genero'],
            'enrolled': ['enrolled', 'in_school', 'school_enrolled', 'is_enrolled'],
            'single_parent': ['single_parent', 'solo_parent', 'single_parent_household'],
            'disability': ['disability', 'pwd', 'has_disability', 'special_needs'],
            'working': ['working', 'employed_child', 'child_labor', 'is_working'],
        }
        
        possible_keys = aliases.get(field_name, [field_name])
        
        for key in possible_keys:
            # Try exact match
            if key in record:
                return record[key]
            # Try case-insensitive match
            for record_key in record.keys():
                if record_key.lower() == key.lower():
                    return record[record_key]
        
        return None
    
    @staticmethod
    def _to_bool(value):
        """Convert various boolean representations to bool."""
        if isinstance(value, bool):
            return value
        if isinstance(value, str):
            return value.lower() in ['true', '1', 'yes', 'y', 'on', 'active']
        if isinstance(value, int):
            return value != 0
        return bool(value)
    
    @staticmethod
    def _update_barangay_metrics(barangay: Barangay, data: dict, submission: PopulationDataSubmission):
        """
        Update population metrics for a barangay.
        Creates or updates BarangayPopulationMetrics record.
        """
        metrics, created = BarangayPopulationMetrics.objects.update_or_create(
            barangay=barangay,
            defaults={
                'source_submission': submission,
                'total_population': data['total'],
                'children_0_2': data['age_groups']['0-2'],
                'children_3_5': data['age_groups']['3-5'],
                'children_6_12': data['age_groups']['6-12'],
                'adolescents_13_17': data['age_groups']['13-17'],
                'adults_18_64': data['age_groups']['18-64'],
                'elderly_65_plus': data['age_groups']['65+'],
                'male_population': data['gender']['male'],
                'female_population': data['gender']['female'],
                'single_parent_households': data['single_parent_households'],
                'children_with_disabilities': data['children_with_disabilities'],
                'working_children': data['working_children'],
                'data_quality_score': 85.0,  # TODO: Calculate based on completeness
            }
        )

        # Keep the barangay-level 2-4 reference population aligned for SNP planning.
        barangay.population_children_2_4 = data.get('children_2_4', 0)
        barangay.save(update_fields=['population_children_2_4'])
        
        logger.info(f"{'Created' if created else 'Updated'} population metrics for {barangay.name}")
        return metrics
    
    @staticmethod
    def _calculate_gap_analysis(barangay: Barangay):
        """
        Calculate enrollment gaps by comparing population data with enrollment data.
        This identifies how many children are not enrolled in each age group/program.
        
        KEY: Enrollment exceeding CDC capacity is NOT a gap if managed via multiple sessions.
        Only flagged as a service gap if sessions needed exceed available sessions per day.
        """
        try:
            # Get or create enrollment data
            enrollment, _ = EnrollmentData.objects.get_or_create(barangay=barangay)
            
            # Get population metrics
            try:
                population = BarangayPopulationMetrics.objects.get(barangay=barangay)
            except BarangayPopulationMetrics.DoesNotExist:
                logger.warning(f"No population metrics for {barangay.name}")
                return None
            
            # Calculate gaps (unenrolled children = population - enrolled)
            gap_0_2 = max(0, population.children_0_2 - enrollment.enrolled_0_2)
            gap_3_5 = max(0, population.children_3_5 - enrollment.enrolled_3_5)
            gap_6_12 = max(0, population.children_6_12 - enrollment.enrolled_6_12)

            # SNP planning basis:
            # compare total public CDC enrollment in the barangay with the 2-4 population reference.
            # This is a PUBLIC CDC COVERAGE GAP, not automatically an out-of-school count,
            # because some children may already be enrolled in private institutions.
            public_cdc_enrollment = sum(
                cdc.current_enrollment for cdc in CDC.objects.filter(barangay=barangay)
            )
            population_children_2_4 = max(
                barangay.population_children_2_4 or 0,
                0,
            )
            public_cdc_gap_children_2_4 = max(0, population_children_2_4 - public_cdc_enrollment)
            
            # Count vulnerable unenrolled children
            vulnerable_unenrolled = min(
                population.children_with_disabilities,
                gap_0_2 + gap_3_5
            )
            
            working_unenrolled = min(
                population.working_children,
                gap_0_2 + gap_3_5 + gap_6_12
            )
            
            # Calculate session-based capacity management
            total_enrolled = enrollment.total_enrolled
            
            # Get CDC info for session capacity
            cdc_capacity_per_session = 30  # Default
            cdc_sessions_per_day = 1  # Default
            cdc_has_service_gap = False
            sessions_needed = 0
            
            try:
                cdc = CDC.objects.filter(barangay=barangay).first()
                if cdc:
                    cdc_capacity_per_session = cdc.capacity_per_session
                    cdc_sessions_per_day = cdc.sessions_per_day
                    
                    # Calculate sessions needed to accommodate enrolled children
                    if total_enrolled > 0:
                        import math
                        sessions_needed = math.ceil(total_enrolled / cdc_capacity_per_session)
                        # Service gap exists only if sessions needed exceed available sessions
                        cdc_has_service_gap = sessions_needed > cdc_sessions_per_day
                        
                        if cdc_has_service_gap:
                            logger.warning(
                                f"CDC service gap for {barangay.name}: "
                                f"{total_enrolled} enrolled needs {sessions_needed} sessions, "
                                f"but only {cdc_sessions_per_day} available"
                            )
                        else:
                            logger.info(
                                f"Enrollment for {barangay.name} managed via {sessions_needed} session(s) "
                                f"(capacity: {cdc_capacity_per_session}/session, available: {cdc_sessions_per_day}/day)"
                            )
            except Exception as e:
                logger.debug(f"CDC info not available for {barangay.name}: {e}")
            
            # Create or update gap analysis
            gap_analysis, created = ChildrenGapAnalysis.objects.update_or_create(
                barangay=barangay,
                defaults={
                    'population_metrics': population,
                    'enrollment_data': enrollment,
                    'gap_0_2': gap_0_2,
                    'gap_3_5': gap_3_5,
                    'gap_6_12': gap_6_12,
                    'vulnerable_children_unenrolled': vulnerable_unenrolled,
                    'working_children_unenrolled': working_unenrolled,
                    'population_children_2_4': population_children_2_4,
                    'public_cdc_enrollment_children_2_4': public_cdc_enrollment,
                    'public_cdc_gap_children_2_4': public_cdc_gap_children_2_4,
                    'enrolled_children_total': total_enrolled,
                    'cdc_capacity_per_session': cdc_capacity_per_session,
                    'sessions_needed_for_enrolled': sessions_needed,
                    'cdc_has_service_gap': cdc_has_service_gap,
                    'calculation_method': 'automated',
                }
            )
            
            gap_msg = (
                f"{gap_analysis.total_gap_all_ages} unenrolled children; "
                f"public CDC 2-4 gap basis: {gap_analysis.public_cdc_gap_children_2_4}"
            )
            if cdc_has_service_gap:
                gap_msg += f" (CDC SERVICE GAP: {sessions_needed} sessions needed)"
            logger.info(f"Gap analysis calculated for {barangay.name}: {gap_msg}")
            return gap_analysis
            
        except Exception as e:
            logger.error(f"Error calculating gap analysis for {barangay.name}: {e}")
            raise
    
    @staticmethod
    def _generate_snp_recommendation(barangay: Barangay):
        """
        Generate SNP (Supervised Neighborhood Play) recommendations based on:
        1. Enrollment gaps (unenrolled children in population)
        2. Vulnerable children (disabilities, malnutrition, working children)
        3. Single parent households
        4. Low enrollment rates
        
        NOTE: If enrolled children exceed single-session capacity, they are
        distributed across multiple sessions (morning, midday, afternoon).
        This is NOT considered a service gap—it's normal CDC operation.
        Only flagged as a service gap if sessions needed exceed available sessions.
        """
        try:
            # Get gap analysis
            try:
                gap_analysis = ChildrenGapAnalysis.objects.get(barangay=barangay)
            except ChildrenGapAnalysis.DoesNotExist:
                logger.warning(f"No gap analysis for {barangay.name}")
                return None
            
            population = gap_analysis.population_metrics
            if not population:
                return None
            
            # Priority breakdown
            # High priority: vulnerable children (disability, malnutrition, working)
            high_priority = gap_analysis.vulnerable_children_unenrolled + gap_analysis.working_children_unenrolled
            
            # Medium priority: children from single parent households
            single_parent_ratio = (population.single_parent_households / population.total_population) if population.total_population > 0 else 0
            medium_priority = int((gap_analysis.total_gap_0_5 * single_parent_ratio))
            
            # General enrollment: remaining unenrolled
            general_priority = gap_analysis.total_gap_0_5 - high_priority - medium_priority
            general_priority = max(0, general_priority)
            
            # Total recommended SNP enrollment (focus on 2-4 public CDC coverage gap).
            snp_gap_basis = gap_analysis.public_cdc_gap_children_2_4
            recommended_enrollment = high_priority + medium_priority + general_priority
            recommended_enrollment = min(recommended_enrollment, snp_gap_basis)  # Cap at 2-4 public CDC gap basis
            
            # If enrollment rate for 0-5 is very low, recommend more aggressive enrollment
            if gap_analysis.enrollment_rate_0_5 < 30 and recommended_enrollment > 0:
                recommended_enrollment = min(recommended_enrollment + 20, snp_gap_basis)
            
            # Ensure minimum viable program (at least 10 children if gaps exist)
            if snp_gap_basis > 0 and recommended_enrollment < 10:
                recommended_enrollment = min(10, snp_gap_basis)
            
            # Calculate budget
            snack_budget = Decimal(recommended_enrollment) * DataIntegrationService.SNACK_BUDGET_PER_CHILD
            activity_budget = Decimal(recommended_enrollment) * DataIntegrationService.ACTIVITY_BUDGET_PER_CHILD
            volunteers_needed = max(5, (recommended_enrollment // 15) * 5)  # 1 volunteer per 15 children
            volunteer_budget = Decimal(volunteers_needed // 5) * DataIntegrationService.VOLUNTEER_SUPERVISION_BUDGET
            
            total_budget = snack_budget + activity_budget + volunteer_budget
            
            # Build rationale (includes session-based capacity info)
            rationale = DataIntegrationService._build_snp_rationale(barangay, gap_analysis, recommended_enrollment)
            
            # Create or update recommendation
            recommendation, created = SNPPlanningRecommendation.objects.update_or_create(
                barangay=barangay,
                defaults={
                    'gap_analysis': gap_analysis,
                    'recommended_snp_enrollment': recommended_enrollment,
                    'high_priority_children': high_priority,
                    'medium_priority_children': medium_priority,
                    'general_enrollment_children': general_priority,
                    'recommended_volunteers': volunteers_needed,
                    'recommended_snack_budget': snack_budget,
                    'recommended_activity_materials_budget': activity_budget,
                    'estimated_budget_needed': volunteer_budget,
                    'recommendation_rationale': rationale,
                    'status': 'recommended',
                }
            )
            
            logger.info(f"SNP recommendation generated for {barangay.name}: {recommended_enrollment} children")
            return recommendation
            
        except Exception as e:
            logger.error(f"Error generating SNP recommendation for {barangay.name}: {e}")
            raise
    
    @staticmethod
    def _build_snp_rationale(barangay: Barangay, gap_analysis: ChildrenGapAnalysis, recommended_enrollment: int) -> str:
        """Build human-readable explanation of SNP recommendation, including session-based capacity info."""
        population = gap_analysis.population_metrics
        
        # Session capacity info
        session_info = ""
        if gap_analysis.enrolled_children_total > 0:
            sessions_needed = gap_analysis.sessions_needed_for_enrolled
            capacity_per_session = gap_analysis.cdc_capacity_per_session
            has_gap = gap_analysis.cdc_has_service_gap
            
            if has_gap:
                session_info = f"""
Enrollment Capacity Status (SERVICE GAP):
- Total enrolled: {gap_analysis.enrolled_children_total} children
- Capacity per session: {capacity_per_session} children
- Sessions needed: {sessions_needed}
- ⚠️ SERVICE GAP DETECTED: Sessions needed exceed available CDC sessions
- RECOMMENDATION: Establish additional session times or CDC branches

"""
            else:
                session_info = f"""
Enrollment Capacity Status (MANAGED VIA SESSIONS):
- Total enrolled: {gap_analysis.enrolled_children_total} children
- Capacity per session: {capacity_per_session} children
- Sessions needed to accommodate: {sessions_needed}
- Current sessions available: Can be provided (e.g., morning, midday, afternoon sessions)
- ✓ All enrolled children can be served via multiple sessions per day

"""
        
        rationale = f"""
SNP Planning Recommendation for {barangay.name}

Population Analysis:
- Total population (0-5 years): {population.total_children_0_5} children
- Enrolled in programs: {population.total_children_0_5 - gap_analysis.total_gap_0_5} children
- Unenrolled (Gap): {gap_analysis.total_gap_0_5} children
- Enrollment Rate: {gap_analysis.enrollment_rate_0_5}%

SNP Gap Basis for Ages 2-4:
- Population aged 2-4 in barangay: {gap_analysis.population_children_2_4} children
- Enrolled in public CDCs: {gap_analysis.public_cdc_enrollment_children_2_4} children
- Public CDC coverage gap: {gap_analysis.public_cdc_gap_children_2_4} children
- NOTE: This gap is the basis for SNP planning, but it is not automatically the same as the out-of-school count because some children may be enrolled in private institutions.

{session_info}
Priority Identification:
- High Priority (Vulnerable): {gap_analysis.vulnerable_children_unenrolled} children
  * Children with disabilities: {population.children_with_disabilities}
  * Working children: {gap_analysis.working_children_unenrolled}
  * Malnourished: {population.malnourished_children}
- Medium Priority (Single Parent Households): {population.single_parent_households} households

Recommendation:
- Plan SNP capacity for up to {recommended_enrollment} additional children based on the 2-4 public CDC coverage gap
- Focus on identifying and prioritizing vulnerable and at-risk children
- Coordinate with health programs for nutritional support
- Target sessions: 2 per week minimum, 2 hours per session
- Expected outcomes: Improved school readiness, nutrition, and development monitoring

CAPACITY MANAGEMENT NOTE:
If enrolled children exceed single-session capacity, they are NOT considered a service gap.
Instead, the CDC manages enrollment through multiple daily sessions (morning, midday, afternoon).
Example: 70 enrolled children ÷ 30 per session = 3 sessions per day.
Only flag as service gap if total enrollment cannot be accommodated even with maximum sessions.

This recommendation is based on automated data integration from population submissions.
""".strip()
        
        return rationale
    
    @staticmethod
    def _log_integration(submission: PopulationDataSubmission, barangays_processed: int, status: str):
        """Log the integration event for audit purposes."""
        DataIntegrationLog.objects.create(
            integration_type='population_submission',
            barangay=None,  # Affects all barangays
            source_submission=submission,
            affected_records_count=barangays_processed,
            status=status,
            message=f"Processed population submission affecting {barangays_processed} barangays",
            processing_time_ms=0,
        )
    
    @staticmethod
    def recalculate_all_recommendations():
        """
        Recalculate all SNP recommendations based on current data.
        Can be called when data quality improves or for manual recalculation.
        """
        count = 0
        for barangay in Barangay.objects.all():
            try:
                DataIntegrationService._calculate_gap_analysis(barangay)
                DataIntegrationService._generate_snp_recommendation(barangay)
                count += 1
            except Exception as e:
                logger.error(f"Error recalculating for {barangay.name}: {e}")
        
        return count
    
    @staticmethod
    def get_barangay_integration_status(barangay: Barangay) -> dict:
        """
        Get complete integration status for a single barangay.
        Used for dashboards and reporting.
        """
        try:
            population = BarangayPopulationMetrics.objects.get(barangay=barangay)
            enrollment = EnrollmentData.objects.get(barangay=barangay)
            gap = ChildrenGapAnalysis.objects.get(barangay=barangay)
            snp = SNPPlanningRecommendation.objects.get(barangay=barangay)
            
            return {
                'barangay': barangay.name,
                'population_metrics': {
                    'total_0_5': population.total_children_0_5,
                    'total_6_12': population.children_6_12,
                    'vulnerable': population.vulnerable_children_count,
                },
                'enrollment': {
                    'enrolled_0_5': enrollment.total_enrolled_0_5,
                    'enrolled_6_12': enrollment.enrolled_6_12,
                },
                'gaps': {
                    'gap_0_5': gap.total_gap_0_5,
                    'gap_6_12': gap.gap_6_12,
                    'enrollment_rate_0_5': gap.enrollment_rate_0_5,
                },
                'snp_plan': {
                    'recommended_enrollment': snp.recommended_snp_enrollment,
                    'high_priority': snp.high_priority_children,
                    'budget': float(snp.total_budget_needed),
                    'status': snp.status,
                }
            }
        except Exception as e:
            logger.error(f"Error getting integration status for {barangay.name}: {e}")
            return None
