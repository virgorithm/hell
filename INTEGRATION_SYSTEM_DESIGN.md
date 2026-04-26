# Fully Integrated Data System Architecture

## Overview

This document describes the newly implemented fully integrated data system that connects population data from the City Health Office (CHO) across departments to the CSWDO for SNP (Supervised Neighborhood Play) planning.

## System Flow

```
CHO (City Health Office)
    ↓ Submits population data
City Planning Office
    ↓ Receives & validates
CSWDO (City Social Welfare Development Office)
    ↓ Triggers automatic integration
    ├─→ Updates barangay population metrics
    ├─→ Calculates enrollment gaps
    ├─→ Analyzes vulnerable children
    └─→ Generates SNP recommendations
```

## Core Components

### 1. **BarangayPopulationMetrics**
Real-time aggregated population data per barangay.

**Fields:**
- Age groups: 0-2, 3-5, 6-12, 13-17, 18-64, 65+
- Gender distribution
- Special demographics:
  - Single parent households
  - Children with disabilities
  - Working children (child labor indicators)
  - Malnourished children (from health data)

**Auto-calculated Properties:**
- `total_children_0_5`: Children 0-5 (early childhood programs)
- `total_school_age_children`: Children 6-12
- `vulnerable_children_count`: Disabilities + working children

**Updated when:** Population submission is received by CSWDO

### 2. **EnrollmentData**
Tracks actual enrollment by barangay and program.

**Fields by Age Group:**
- enrolled_0_2, enrolled_3_5, enrolled_6_12

**Fields by Program:**
- daycare_enrollment
- preschool_enrollment
- school_enrollment
- feeding_program_enrollment
- health_checkup_enrollment
- nutrition_program_enrollment

**Auto-calculated Properties:**
- `total_enrolled_0_5`: Sum of 0-2 and 3-5
- `total_enrolled`: Sum of all age groups

**Updated from:** CDC records and child enrollment data

### 3. **ChildrenGapAnalysis**
Automatically calculated gaps between population and enrollment.

**Calculated Gaps:**
- `gap_0_2`, `gap_3_5`, `gap_6_12`: Unenrolled children by age
- `vulnerable_children_unenrolled`: Disabled children not enrolled
- `working_children_unenrolled`: Working children not in school

**Key Metrics:**
- `enrollment_rate_0_5`: Percentage of 0-5 year olds enrolled
- `enrollment_rate_6_12`: Percentage of 6-12 year olds enrolled
- `total_gap_0_5`: Total unenrolled 0-5 age group
- `total_gap_all_ages`: Total unenrolled children

**Example:** 
- Barangay Talao-Talao has 500 children aged 0-4
- Only 100 are enrolled in school/daycare
- Gap = 400 unenrolled children
- System automatically identifies this

### 4. **SNPPlanningRecommendation**
Automatic SNP recommendations based on population gaps and vulnerability.

**Recommended Targets:**
- `recommended_snp_enrollment`: Total children for SNP
- `high_priority_children`: Vulnerable (disabled, malnourished, working)
- `medium_priority_children`: From single parent households
- `general_enrollment_children`: General unenrolled

**Program Details:**
- `recommended_sessions_per_week`: Default 2
- `recommended_hours_per_session`: Default 2
- `recommended_volunteers`: Based on children count

**Budget Calculation:**
- `recommended_snack_budget`: PHP 2,000 per child per year
- `recommended_activity_materials_budget`: PHP 1,500 per child per year
- `estimated_budget_needed`: Volunteer coordination costs

**Status Tracking:**
- recommended → approved → implemented → in_progress → completed

### 5. **DataIntegrationLog**
Audit trail of all integration events.

**Tracks:**
- When population data was processed
- Which barangays were affected
- Processing status (success/partial/failed)
- Error messages for debugging

## Data Integration Workflow

### Step 1: Population Data Reception
```
CHO submits population data file (CSV/Excel)
↓
City Planning validates and forwards to CSWDO
↓
CSWDO marks as "received_by_cswdo"
```

### Step 2: Automatic Analysis and Integration
```
DataIntegrationService.process_population_submission(submission_id)
├── Parse population data from file
├── Aggregate by barangay
│   ├── Count by age groups
│   ├── Count gender distribution
│   ├── Identify single parent households
│   ├── Count children with disabilities
│   └── Count working children
└── For each barangay:
    ├── Update BarangayPopulationMetrics
    ├── Calculate ChildrenGapAnalysis
    │   (Compare population vs enrollment)
    ├── Generate SNPPlanningRecommendation
    │   (Based on gaps and vulnerability)
    └── Create DataIntegrationLog entry
```

### Step 3: Gap Identification
```
Population Metrics: 500 children aged 0-4 in Barangay X
  ↓
Enrollment Data: 100 children enrolled in programs
  ↓
Gap Analysis: 400 children NOT enrolled
  ↓
Identifies: 50 disabled, 100 from poor families, 250 general
  ↓
SNP Recommendation: Enroll 150 in SNP (high + medium priority)
```

### Step 4: SNP Planning
```
SNP Recommendation includes:
├── Target enrollment: 150 children
├── Priority breakdown:
│   ├── High (vulnerable): 50 children
│   ├── Medium (at-risk): 40 children
│   └── General: 60 children
├── Program schedule: 2x per week, 2 hours each
├── Resource needs:
│   ├── Volunteers: 10-15 people
│   ├── Budget: ~450,000 PHP
│   └── Materials: Snacks, activity supplies
└── Status: Ready for CSWDO approval
```

## API Endpoints

### Population Metrics
```
GET /api/integration/population-metrics/
GET /api/integration/population-metrics/?barangay_id=1
```

### Enrollment Data
```
GET /api/integration/enrollment/
GET /api/integration/enrollment/summary/
```

### Gap Analysis
```
GET /api/integration/gap-analysis/
GET /api/integration/gap-analysis/gaps_by_priority/
GET /api/integration/gap-analysis/vulnerable_children_analysis/
```

### SNP Recommendations
```
GET /api/integration/snp-recommendations/
GET /api/integration/snp-recommendations/?barangay_id=1
GET /api/integration/snp-recommendations/high_priority_barangays/
GET /api/integration/snp-recommendations/budget_summary/
POST /api/integration/snp-recommendations/{id}/approve_recommendation/
```

### Barangay Integration Status
```
GET /api/integration/barangay-status/all_barangays/
GET /api/integration/barangay-status/?barangay_id=1
```

### Integration Logs (Admin only)
```
GET /api/integration/logs/
GET /api/integration/logs/?type=population_submission
```

## Example Response: Barangay Integration Status

```json
{
  "barangay_name": "Talao-Talao",
  "population_metrics": {
    "total_0_5": 500,
    "total_6_12": 350,
    "vulnerable": 75
  },
  "enrollment": {
    "enrolled_0_5": 100,
    "enrolled_6_12": 280
  },
  "gaps": {
    "gap_0_5": 400,
    "gap_6_12": 70,
    "enrollment_rate_0_5": 20.0,
    "enrollment_rate_6_12": 80.0
  },
  "snp_plan": {
    "recommended_enrollment": 150,
    "high_priority": 50,
    "budget": 450000,
    "status": "recommended"
  }
}
```

## Benefits

1. **Automatic Gap Identification**
   - No manual counting needed
   - Real-time updates when new data arrives
   - Identifies vulnerable populations automatically

2. **Data-Driven Planning**
   - SNP targets based on actual population data
   - Resource allocation optimized by barangay needs
   - Budget recommendations automatically calculated

3. **Cross-Department Coordination**
   - Population data flows CHO → Planning → CSWDO
   - All departments see same data
   - Reduces manual data gathering and inconsistencies

4. **Transparency and Accountability**
   - Integration logs show what happened and when
   - Rationale for SNP recommendations documented
   - Audit trail for compliance

5. **Scalability**
   - Works for any number of barangays
   - Automatic recalculation when data updates
   - Can handle multiple data sources

## Configuration and Customization

### Budget Calculations
Edit constants in `DataIntegrationService`:
```python
SNACK_BUDGET_PER_CHILD = Decimal('2000.00')  # PHP per year
ACTIVITY_BUDGET_PER_CHILD = Decimal('1500.00')  # PHP per year
VOLUNTEER_SUPERVISION_BUDGET = Decimal('50000.00')  # PHP per 5 volunteers
```

### Enrollment Priority Thresholds
Adjust in `_generate_snp_recommendation()` method to change when SNP is recommended:
```python
if gap_analysis.enrollment_rate_0_5 < 30:  # If less than 30% enrolled
    recommend_more_aggressive_enrollment()
```

## Integration with SNP Model

The existing SNP model is enhanced with automatic linking:
```python
SNP.estimated_unenrolled_children  # Now auto-populated from gap analysis
SNP.target_children  # Can be pre-filled from recommendation
```

## Next Steps for Implementation

1. **Run migrations:**
   ```bash
   python manage.py makemigrations
   python manage.py migrate
   ```

2. **Test the integration:**
   ```bash
   # Upload a population data file through the API
   # Mark it as received_by_cswdo
   # Check integration endpoints to verify data flows
   ```

3. **Customize for your needs:**
   - Adjust budget calculations
   - Fine-tune vulnerability scoring
   - Add health data integration (nutrition status)

4. **Dashboard integration:**
   - Add integration endpoints to frontend
   - Create visualizations of gaps and recommendations
   - Show SNP planning timeline

## Database Schema

The system adds these tables:
- `core_barangaypopulationmetrics`
- `core_enrollmentdata`
- `core_childrenmaganalysis`
- `core_snpplanningrecommendation`
- `core_dataintegrationlog`

All with proper foreign keys to `core_barangay` for data consistency.

## Performance Considerations

- Aggregation queries are optimized with select_related/prefetch_related
- Automatic calculations trigger only when data is submitted
- Integration can be run in background task for large datasets
- Logs are retained for audit but can be archived

## Security

- Integration respects user roles (CHO, Planning, CSWDO, Admin)
- Sensitive data (population, vulnerable children) is role-restricted
- Audit logs track all changes
- Data validation occurs at multiple points

## Troubleshooting

See integration logs for debugging:
```
GET /api/integration/logs/?type=population_submission
```

Common issues:
1. **No data appearing**: Check if barangay names match exactly
2. **Incorrect gaps**: Verify enrollment data is updated
3. **Missing recommendations**: Check if gap analysis ran successfully
