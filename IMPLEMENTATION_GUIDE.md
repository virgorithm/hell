# Implementation Guide - Fully Integrated Data System

## Quick Start

### 1. Create Database Migrations

```bash
cd c:\Users\PC\cswdo_system
python manage.py makemigrations
python manage.py migrate
```

### 2. Test the Integration

**Step A: Create Test Data**

Create a test CSV file with population data (e.g., `test_population.csv`):
```csv
name,age,gender,barangay,enrolled,single_parent,disability,working
Juan,3,M,Talao-Talao,1,0,0,0
Maria,4,F,Talao-Talao,1,0,0,0
Pedro,2,M,Talao-Talao,0,1,0,0
...
```

**Step B: Submit via API**

```bash
# Get authentication token
curl -X POST http://localhost:8000/api/token/ \
  -H "Content-Type: application/json" \
  -d '{"username":"cho_user","password":"password"}'

# Upload population data (as CHO)
curl -X POST http://localhost:8000/api/population-data/ \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "data_file=@test_population.csv" \
  -F "title=Talao-Talao Population Survey" \
  -F "description=Population and enrollment survey for Talao-Talao barangay"

# Mark as received (as Planning officer)
curl -X POST http://localhost:8000/api/population-data/{id}/mark_received/ \
  -H "Authorization: Bearer PLANNING_TOKEN"

# Send to CSWDO (as Planning officer)
curl -X POST http://localhost:8000/api/population-data/{id}/send_to_cswdo/ \
  -H "Authorization: Bearer PLANNING_TOKEN"

# Mark as received and trigger integration (as CSWDO admin)
curl -X POST http://localhost:8000/api/population-data/{id}/mark_received_by_cswdo/ \
  -H "Authorization: Bearer ADMIN_TOKEN"
```

**Step C: View Integrated Data**

```bash
# View barangay status (automatic integration results)
curl http://localhost:8000/api/integration/barangay-status/all_barangays/ \
  -H "Authorization: Bearer YOUR_TOKEN"

# View gap analysis
curl http://localhost:8000/api/integration/gap-analysis/ \
  -H "Authorization: Bearer YOUR_TOKEN"

# View SNP recommendations
curl http://localhost:8000/api/integration/snp-recommendations/high_priority_barangays/ \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Data Flow Walkthrough

### Scenario: Population Survey for Barangay Talao-Talao

**Initial Data:**
- Total children 0-4: 500
- Enrolled in daycare/preschool: 100
- With disabilities: 45
- From single parent homes: 120
- Working children: 10

**Step 1: CHO Submission**
```
CHO uploads population_talao_talao.csv with 500 child records
```

**Step 2: Automatic Processing (When marked received by CSWDO)**
```
DataIntegrationService.process_population_submission(submission_id)
│
├─ Parse CSV → 500 records
├─ Aggregate by barangay "Talao-Talao"
│  ├─ Count age groups
│  ├─ Identify disabilities (45 children)
│  ├─ Identify single parent households (120)
│  ├─ Identify working children (10)
│  └─ Track enrollment status
│
├─ Update BarangayPopulationMetrics
│  total_population: 500
│  children_0_2: 150
│  children_3_5: 350
│  children_with_disabilities: 45
│  single_parent_households: 120
│  working_children: 10
│
├─ Calculate ChildrenGapAnalysis
│  gap_0_2: 150 - 30 = 120 (unenrolled)
│  gap_3_5: 350 - 70 = 280 (unenrolled)
│  total_gap_0_5: 400
│  enrollment_rate_0_5: 20%
│
└─ Generate SNPPlanningRecommendation
   High Priority (vulnerable):
   - Disabled children not enrolled: 30
   - Working children: 10
   - Total high priority: 40 children
   
   Medium Priority (at-risk):
   - Single parent households: ~60 children
   
   General Priority:
   - Remaining unenrolled: 50 children
   
   RECOMMENDATION:
   ├─ Enroll 150 children in SNP
   ├─ Focus on high priority first (40)
   ├─ Then medium priority (60)
   ├─ Then general (50)
   ├─ Schedule: 2x per week, 2 hours each
   ├─ Need: 10 volunteers
   └─ Budget: ~450,000 PHP
       - Snacks: 300,000 PHP
       - Activities: 225,000 PHP
       - Coordination: 25,000 PHP
```

**Step 3: CSWDO Uses Recommendation**
```
SNP Manager reviews recommendation and approves it:
POST /api/integration/snp-recommendations/{id}/approve_recommendation/

Now SNP program planning can:
✓ Know exactly how many children to target
✓ Prioritize vulnerable children
✓ Plan adequate budget
✓ Estimate volunteer needs
✓ Schedule appropriate sessions
```

## Key Integration Points

### 1. Population Data → Barangay Metrics
File: `core/services/data_integration_service.py`
Function: `_update_barangay_metrics()`

Transforms raw population CSV into aggregated metrics by barangay.

### 2. Population + Enrollment → Gap Analysis
File: `core/services/data_integration_service.py`
Function: `_calculate_gap_analysis()`

Compares population data with actual enrollment to find unenrolled children.

**KEY CONCEPT: Session-Based Capacity Management**

Enrollment exceeding CDC single-session capacity is **NOT a service gap**. Instead:
- CDCs manage overflow through multiple daily sessions (morning, midday, afternoon)
- Example: 70 enrolled ÷ 30 per session = 3 sessions per day
- Service gap exists ONLY if sessions needed exceed available sessions

The system now tracks:
- `enrolled_children_total`: Current total enrollment
- `cdc_capacity_per_session`: CDC capacity per single session (default: 30)
- `sessions_needed_for_enrolled`: Calculated sessions needed
- `cdc_has_service_gap`: True only if sessions needed > sessions available

**To Configure CDC Sessions:**
1. Go to Django admin → CDC list
2. Update each CDC:
   - `capacity_per_session`: Max children per session (e.g., 30)
   - `sessions_per_day`: Available sessions (e.g., 3 for morning, midday, afternoon)
3. System automatically calculates if service gaps exist

**Example Scenarios:**
- ✓ 70 enrolled, 30/session, 3 sessions/day = NO gap (fits within capacity)
- ✗ 100 enrolled, 30/session, 2 sessions/day = GAP (needs 4 sessions, only 2 available)

For detailed information, see [CDC_SESSION_CAPACITY_MANAGEMENT.md](CDC_SESSION_CAPACITY_MANAGEMENT.md)

### 3. Gap + Vulnerability → SNP Recommendation
File: `core/services/data_integration_service.py`
Function: `_generate_snp_recommendation()`

Creates actionable SNP planning based on:
- Enrollment gaps (how many are not in school)
- Vulnerability (disability, malnutrition, working children)
- Risk factors (single parent homes, poverty)

### 4. Views → API Endpoints
File: `core/views/integration_view.py`

Provides REST API for accessing all integrated data:
- `BarangayPopulationMetricsViewSet`
- `EnrollmentDataViewSet`
- `ChildrenGapAnalysisViewSet`
- `SNPPlanningRecommendationViewSet`
- `BarangayIntegrationStatusViewSet`
- `DataIntegrationLogViewSet`

## Customization Examples

### Change SNP Enrollment Target Strategy

```python
# In core/services/data_integration_service.py
# Method: _generate_snp_recommendation()

# Current: Focus on 0-5 age group
# To also include 6-12:

recommended_enrollment = min(
    gap_analysis.total_gap_0_5 + gap_analysis.gap_6_12,  # Include older children
    available_budget / cost_per_child
)
```

### Add Health Data Integration

```python
# Get nutritional status for barangay
from core.models import HealthNutrition, Report

health_data = HealthNutrition.objects.filter(
    report__cdc__barangay=barangay
).aggregate(
    malnourished=Sum('malnourished'),
    normal=Sum('normal')
)

# Use in recommendation
metrics.malnourished_children = health_data['malnourished']
metrics.normal_nutrition_children = health_data['normal']
```

### Adjust Budget Calculations

```python
# In DataIntegrationService class, update constants:

SNACK_BUDGET_PER_CHILD = Decimal('1500.00')  # Reduced from 2000
ACTIVITY_BUDGET_PER_CHILD = Decimal('1000.00')  # Reduced from 1500
VOLUNTEER_SUPERVISION_BUDGET = Decimal('30000.00')  # Reduced from 50000
```

### Add Geographic Consideration

```python
# In _generate_snp_recommendation():

# If barangay is remote, increase budget
if is_remote_barangay(barangay):
    additional_transport_budget = Decimal(500) * recommended_enrollment
    total_budget += additional_transport_budget
```

## Database Queries for Analysis

### Find all barangays with low enrollment rates

```python
from core.models import ChildrenGapAnalysis

low_enrollment = ChildrenGapAnalysis.objects.filter(
    enrollment_rate_0_5__lt=30
).order_by('enrollment_rate_0_5')

for gap in low_enrollment:
    print(f"{gap.barangay.name}: {gap.enrollment_rate_0_5}%")
```

### Get total budget needed for SNP across city

```python
from core.models import SNPPlanningRecommendation
from django.db.models import Sum

total = SNPPlanningRecommendation.objects.aggregate(
    budget=Sum('total_budget_needed'),
    children=Sum('recommended_snp_enrollment')
)

print(f"Total SNP Budget: {total['budget']} PHP")
print(f"Total Children: {total['children']}")
```

### Find barangays with most vulnerable children

```python
from core.models import BarangayPopulationMetrics
from django.db.models import F, Sum

most_vulnerable = BarangayPopulationMetrics.objects.annotate(
    vulnerable=F('children_with_disabilities') + F('working_children')
).order_by('-vulnerable')[:10]
```

## Frontend Integration

### Example React Component: SNP Recommendations Dashboard

```jsx
// SuspendedNeighborhoodPlayDashboard.jsx
import React, { useEffect, useState } from 'react';
import axios from 'axios';

export function SNPDashboard() {
  const [recommendations, setRecommendations] = useState([]);
  const [budget, setBudget] = useState(0);

  useEffect(() => {
    // Fetch high priority barangays
    axios.get('/api/integration/snp-recommendations/high_priority_barangays/')
      .then(response => {
        setRecommendations(response.data.top_10_barangays);
      });

    // Fetch budget summary
    axios.get('/api/integration/snp-recommendations/budget_summary/')
      .then(response => {
        setBudget(response.data.total_budget_needed);
      });
  }, []);

  return (
    <div>
      <h1>SNP Program Planning</h1>
      <div>Total Budget Needed: ₱{budget.toLocaleString()}</div>
      
      <table>
        <thead>
          <tr>
            <th>Barangay</th>
            <th>Children to Enroll</th>
            <th>High Priority</th>
            <th>Budget</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {recommendations.map(rec => (
            <tr key={rec.barangay}>
              <td>{rec.barangay}</td>
              <td>{rec.recommended_enrollment}</td>
              <td>{rec.high_priority_children}</td>
              <td>₱{rec.budget_needed.toLocaleString()}</td>
              <td>
                <button onClick={() => approveRecommendation(rec.id)}>
                  Approve
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

## Troubleshooting

### Issue: No data appears after submission

**Check:**
1. Barangay name in CSV matches exactly with barangay in database
2. Required columns exist: name, age, barangay, gender
3. Data was marked as `received_by_cswdo`

**Debug:**
```python
# Check integration logs
from core.models import DataIntegrationLog
logs = DataIntegrationLog.objects.filter(status='failed')
for log in logs:
    print(log.message)
```

### Issue: Enrollment gaps are 0

**Cause:** No enrollment data exists for barangay

**Fix:**
```python
# Ensure enrollment data is updated
from core.models import EnrollmentData, CDC, Child
from django.db.models import Count

for barangay in Barangay.objects.all():
    enrolled_0_2 = Child.objects.filter(
        cdc__barangay=barangay,
        age__lte=2
    ).count()
    
    EnrollmentData.objects.update_or_create(
        barangay=barangay,
        defaults={'enrolled_0_2': enrolled_0_2}
    )
```

### Issue: SNP recommendation status not changing

**Check:**
1. User has admin role
2. Recommendation exists
3. Use correct endpoint: `/snp-recommendations/{id}/approve_recommendation/`

## Performance Optimization

For large datasets (>10,000 population records):

1. **Process in batches:**
```python
# In data_integration_service.py
batch_size = 1000
for i in range(0, len(records), batch_size):
    batch = records[i:i+batch_size]
    process_batch(batch)
```

2. **Use Celery for background processing:**
```python
from celery import shared_task

@shared_task
def process_population_submission_task(submission_id):
    DataIntegrationService.process_population_submission(submission_id)
```

3. **Index frequently queried fields:**
```python
# In models
class Meta:
    indexes = [
        models.Index(fields=['barangay', 'status']),
        models.Index(fields=['enrollment_rate_0_5']),
    ]
```

## Support and Maintenance

- Monitor integration logs regularly for failures
- Update budgets quarterly based on actual costs
- Review recommendations weekly and adjust thresholds
- Archive old integration logs annually
- Run `DataIntegrationService.recalculate_all_recommendations()` after data cleanup

