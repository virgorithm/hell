# CDC Session-Based Capacity Management

## Overview

**Session-based capacity management** is a key operational model for CDCs (Child Development Centers) that allows them to serve more children than their single-session capacity without creating a service gap.

### The Core Concept

Instead of viewing CDC capacity as a hard limit on total enrollment, capacity is defined **per session**. CDCs manage overflow enrollment by organizing **multiple sessions throughout the day**.

**Example:**
```
CDC Capacity per Session: 30 children
Total Enrollment: 70 children
Solution: Divide into 3 sessions
  - Morning Session: 24 children
  - Midday Session: 23 children  
  - Afternoon Session: 23 children
Result: All 70 children served, no service gap
```

### When Is There a Service Gap?

A **service gap exists ONLY** when:
- Enrolled children cannot be accommodated even across available daily sessions
- Example: 100 children enrolled, 30 per session, only 2 sessions per day available
- Sessions needed (4) exceed available sessions (2)

This is **NOT** a service gap:
- Enrollment exceeds single-session capacity but fits within multiple daily sessions
- Example: 70 enrolled, 30 per session, 3 sessions per day available = perfect fit

---

## System Implementation

### 1. CDC Model Changes

New fields added to track session capacity:

```python
class CDC(models.Model):
    # ... existing fields ...
    
    capacity_per_session = IntegerField(default=30)
    # Maximum children per single session
    # Example: 30 for morning session
    
    sessions_per_day = IntegerField(default=1)
    # Number of available sessions per day
    # Example: 3 = morning (1), midday (2), afternoon (3)
```

### 2. CDC Helper Properties

Calculated properties for capacity analysis:

```python
@property
def effective_capacity(self):
    """Total capacity considering all daily sessions"""
    return self.capacity_per_session * self.sessions_per_day
    # Example: 30 × 3 = 90 total capacity

@property
def sessions_needed(self):
    """Calculate sessions needed for current enrollment"""
    return ceil(self.current_enrollment / self.capacity_per_session)
    # Example: 70 ÷ 30 = 3 sessions needed

@property
def can_accommodate_all(self):
    """Check if enrollment fits within available sessions"""
    return self.current_enrollment <= self.effective_capacity
    # True if: 70 ≤ (30 × 3)

@property
def service_gap_exists(self):
    """True only if sessions needed exceed available sessions"""
    return self.sessions_needed > self.sessions_per_day
    # True if: 4 sessions needed > 3 available
```

### 3. Gap Analysis Model Changes

New fields in `ChildrenGapAnalysis` to track session capacity status:

```python
class ChildrenGapAnalysis(models.Model):
    # ... existing gap fields ...
    
    enrolled_children_total = IntegerField(default=0)
    # Total children currently enrolled (serves as baseline for session calc)
    
    cdc_capacity_per_session = IntegerField(default=30)
    # CDC capacity per session at time of analysis
    
    sessions_needed_for_enrolled = IntegerField(default=0)
    # Number of sessions needed to accommodate enrolled children
    
    cdc_has_service_gap = BooleanField(default=False)
    # True only if sessions_needed > available_sessions
```

### 4. Service Logic Updates

The `DataIntegrationService._calculate_gap_analysis()` method now:

1. **Calculates enrollment gaps** (unchanged)
   - Gap = Population - Currently Enrolled
   - Example: 100 total children - 70 enrolled = 30 gap

2. **Analyzes CDC session capacity** (NEW)
   - Gets CDC configuration (capacity per session, sessions per day)
   - Calculates sessions needed for current enrollment
   - Determines if service gap exists based on available sessions

3. **Logs appropriately**
   - ✓ When enrollment is managed via sessions: "Enrollment for X managed via 3 sessions"
   - ⚠️ When service gap exists: "CDC SERVICE GAP: 4 sessions needed but only 3 available"

**Example Log Output:**
```
INFO: Enrollment for Barangay Talao-Talao managed via 3 sessions
      (capacity: 30/session, available: 3/day)

WARNING: CDC service gap for Barangay X: 
         120 enrolled needs 4 sessions, but only 2 available
```

---

## How It Works: Step-by-Step

### Scenario 1: Enrollment Within Capacity ✓

```
Population: 100 children (0-5 years)
CDC Capacity per Session: 30
CDC Sessions per Day: 3
Current Enrollment: 70

Calculation:
1. Gap Analysis: 100 - 70 = 30 unenrolled children
2. Sessions Needed: ceil(70 ÷ 30) = 3
3. Available Sessions: 3
4. Can Accommodate: 3 ≤ 3 = YES ✓
5. Service Gap: NO ✗

Result: 30 unenrolled children (true gap)
        70 enrolled distributed across 3 daily sessions
        No service gap - all enrolled children served
```

### Scenario 2: Enrollment Exceeds Single Session (Normal) ✓

```
Population: 100 children (0-5 years)
CDC Capacity per Session: 30
CDC Sessions per Day: 3
Current Enrollment: 75

Calculation:
1. Gap Analysis: 100 - 75 = 25 unenrolled children
2. Sessions Needed: ceil(75 ÷ 30) = 3
3. Available Sessions: 3
4. Can Accommodate: 3 ≤ 3 = YES ✓
5. Service Gap: NO ✗

Result: 25 unenrolled children (true gap)
        75 enrolled distributed across 3 daily sessions
        No service gap - all enrolled children served
```

### Scenario 3: Enrollment Exceeds All Sessions (Service Gap) ⚠️

```
Population: 100 children (0-5 years)
CDC Capacity per Session: 30
CDC Sessions per Day: 2
Current Enrollment: 90

Calculation:
1. Gap Analysis: 100 - 90 = 10 unenrolled children
2. Sessions Needed: ceil(90 ÷ 30) = 3
3. Available Sessions: 2
4. Can Accommodate: 3 > 2 = NO ✗
5. Service Gap: YES ⚠️

Result: 10 unenrolled children (true gap)
        90 enrolled needs 3 sessions, but only 2 available
        SERVICE GAP EXISTS - need additional session or CDC
```

---

## SNP Recommendation Impact

When generating SNP (Supervised Neighborhood Play) recommendations:

1. **Unenrolled Gap**: Still the focus
   - We recommend SNP for identified unenrolled children
   - Vulnerable children prioritized

2. **Session Capacity Status**: Documented for context
   - If NO service gap: "All enrolled children accommodated via X sessions"
   - If service gap exists: "⚠️ SERVICE GAP DETECTED - need additional session capacity"

3. **Budget Calculation**: Unchanged
   - Based on recommended additional enrollment
   - Not affected by session distribution

**Example SNP Recommendation:**
```
Gap: 30 unenrolled children (out of 100 population)
Enrollment: 70 children managed via 3 daily sessions ✓
Service Gap: NO
SNP Recommendation: Enroll 15 additional vulnerable children
Expected Enrollment After SNP: 85 (would need 3 sessions still)
```

---

## Configuration Examples

### Small CDC (Single Session)

```python
CDC Configuration:
  capacity_per_session = 25
  sessions_per_day = 1
  effective_capacity = 25 (can serve only 25 children per day)
  
If enrollment = 30:
  sessions_needed = 2
  service_gap_exists = True (2 sessions needed > 1 available)
  → Need to expand sessions or establish new CDC
```

### Medium CDC (Multiple Sessions)

```python
CDC Configuration:
  capacity_per_session = 30
  sessions_per_day = 2
  effective_capacity = 60 (can serve up to 60 per day)
  
If enrollment = 60:
  sessions_needed = 2
  service_gap_exists = False (2 sessions needed = 2 available)
  → Perfect utilization
  
If enrollment = 75:
  sessions_needed = 3
  service_gap_exists = True (3 sessions needed > 2 available)
  → Need additional session or CDC
```

### Large CDC (Full Day Coverage)

```python
CDC Configuration:
  capacity_per_session = 40
  sessions_per_day = 3
  effective_capacity = 120 (can serve up to 120 per day)
  
If enrollment = 110:
  sessions_needed = 3
  service_gap_exists = False (3 sessions needed = 3 available)
  → All children served
  
If enrollment = 150:
  sessions_needed = 4
  service_gap_exists = True (4 sessions needed > 3 available)
  → Need additional session or CDC expansion
```

---

## Database Fields Summary

### CDC Model
| Field | Type | Default | Purpose |
|-------|------|---------|---------|
| `capacity_per_session` | IntegerField | 30 | Max children per single session |
| `sessions_per_day` | IntegerField | 1 | Available sessions per day (morning, midday, afternoon) |
| `effective_capacity` | Property | N/A | Total capacity = per_session × sessions_per_day |
| `sessions_needed` | Property | N/A | ceil(current_enrollment / capacity_per_session) |
| `can_accommodate_all` | Property | N/A | enrollment ≤ effective_capacity |
| `service_gap_exists` | Property | N/A | sessions_needed > sessions_per_day |

### ChildrenGapAnalysis Model
| Field | Type | Default | Purpose |
|-------|------|---------|---------|
| `enrolled_children_total` | IntegerField | 0 | Total enrolled (baseline for sessions) |
| `cdc_capacity_per_session` | IntegerField | 30 | Capacity at time of analysis |
| `sessions_needed_for_enrolled` | IntegerField | 0 | Calculated sessions needed |
| `cdc_has_service_gap` | BooleanField | False | sessions_needed > available_sessions |

---

## Reporting and Analytics

### Gap Analysis Report
Shows:
- **Unenrolled Children**: Population not yet in any program (true gap)
- **Enrollment Status**: How enrolled children are distributed across sessions
- **Service Gap Flag**: Whether CDC capacity is exceeded

### SNP Recommendations
Includes:
- Target unenrolled children for SNP enrollment
- Current enrollment session distribution
- Whether service gaps exist and need resolution
- Rationale includes session management context

### Dashboard Indicators
- 🟢 Green: All enrolled children accommodated within available sessions
- 🟠 Orange: Approaching session capacity limit
- 🔴 Red: Service gap exists - sessions needed exceed available

---

## Key Principles

1. **Enrollment Cap ≠ Capacity Limit**
   - Enrollment can exceed single-session capacity
   - Managed through multiple daily sessions

2. **Session Flexibility**
   - CDCs can organize sessions at different times
   - Common pattern: Morning, Midday, Afternoon
   - Allows same facility to serve more children

3. **Service Gap Definition**
   - NOT: Enrollment exceeds single session
   - IS: Enrollment exceeds all available daily sessions

4. **Operational Benefit**
   - Maximizes facility utilization
   - Serves more children with existing infrastructure
   - Only flag for expansion when truly needed

5. **Data-Driven Planning**
   - SNP recommendations based on unenrolled gap
   - Capacity planning based on session requirements
   - Prevents false service gap reporting

---

## Implementation Notes

### Migration Required
- Add `capacity_per_session` and `sessions_per_day` to CDC model
- Add 4 new fields to ChildrenGapAnalysis model
- Update default values in existing CDC records

### Data Migration
```python
# For existing CDCs, assume:
# - capacity_per_session = max_capacity (single session)
# - sessions_per_day = 1 (baseline, can be updated)
```

### Testing Scenarios
1. ✓ Enrollment < capacity (single session)
2. ✓ Enrollment > capacity but within multiple sessions
3. ✓ Enrollment > all available sessions (service gap)
4. ✓ SNP recommendations with various capacity scenarios
5. ✓ Logging differentiation (normal vs gap)

---

## FAQ

**Q: Is 70 children enrolled when capacity is 30 a problem?**
A: No, if sessions are available. 70 ÷ 30 = 2.33, so 3 sessions needed. If 3 daily sessions are configured, this is fine.

**Q: What if we have 70 children but only 1 session per day?**
A: This IS a service gap. 70 ÷ 30 = 2.33 (3 sessions needed), but only 1 available. CDC needs to expand sessions or we need a second CDC.

**Q: Does this affect SNP program recommendations?**
A: Only for documentation. SNP still targets unenrolled children, but rationale now explains how enrolled children are managed via sessions.

**Q: How do I set sessions_per_day for an existing CDC?**
A: In Django admin, select the CDC and update the `sessions_per_day` field. Default is 1 (baseline). Update to 2 or 3 if operating multiple sessions.

**Q: Can sessions_per_day be 0?**
A: No. Minimum is 1 (single session). If CDC is closed, mark `is_active = False` instead.

---

## Related Documentation

- [INTEGRATION_SYSTEM_DESIGN.md](INTEGRATION_SYSTEM_DESIGN.md) - Overall data integration
- [SYSTEM_OVERVIEW.md](SYSTEM_OVERVIEW.md) - Executive summary
- [IMPLEMENTATION_GUIDE.md](IMPLEMENTATION_GUIDE.md) - Implementation steps
