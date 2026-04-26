# Quick Reference: Session-Based Capacity Management

## The Concept in 30 Seconds

**Old Thinking:** "CDC has capacity of 30, so 70 enrolled = problem"

**New Thinking:** "CDC serves 30 per session, 70 enrolled = 3 sessions (morning, midday, afternoon) = normal operation"

---

## Key Difference

| Situation | Before | After |
|-----------|--------|-------|
| 70 enrolled, capacity 30/session, 3 sessions available | ❌ Flagged as gap | ✅ Normal operation |
| 100 enrolled, capacity 30/session, 2 sessions available | ❌ Flagged as gap | ⚠️ True service gap |
| 25 enrolled, capacity 30/session, 1 session available | ✅ Normal | ✅ Normal |

---

## What Changed

### For Administrators

**Where:** Django Admin → Core → CDC

**Update each CDC:**
```
capacity_per_session: How many children per single session?
  (Usually 25-40, default 30)

sessions_per_day: How many sessions can the CDC run?
  (1 = morning only, 2 = morning + afternoon, 3 = morning + midday + afternoon)
```

That's it! System calculates everything automatically.

### For Data Analysts

**What You'll See Now:**

When viewing gap analysis:
- Still see unenrolled children (true gap)
- NEW: See how enrolled children are distributed across sessions
- NEW: Clear warning if sessions needed exceed available sessions

Example:
```
Unenrolled: 30 children (the actual gap)
Enrolled: 70 children managed via 3 daily sessions (NOT a gap)
Service Gap Flag: False (everything fits)
```

### For Programmers

**Key Methods:**

```python
# Check if CDC can handle enrollment
cdc.can_accommodate_all()  # True if enrollment ≤ (capacity × sessions)

# How many sessions are needed?
cdc.sessions_needed  # ceil(enrollment / capacity_per_session)

# Is there a real problem?
cdc.service_gap_exists  # True only if sessions_needed > sessions_per_day

# Gap analysis includes session info
gap_analysis.cdc_has_service_gap  # Automatically calculated
gap_analysis.sessions_needed_for_enrolled  # For reference
```

---

## Real-World Example

### Scenario: Barangay Talao-Talao

**Population Data:**
- 0-4 years: 100 children
- Currently enrolled: 70

**CDC Configuration:**
- Capacity per session: 30 children
- Sessions per day: 3 (morning 8am, midday 11am, afternoon 2pm)
- Effective daily capacity: 90 children

**System Calculation:**
- Unenrolled children: 100 - 70 = **30 gap**
- Sessions needed for 70: ceil(70/30) = **3 sessions**
- Available sessions: **3 per day**
- Service gap exists? **NO** ✓
- Interpretation: Enrollment fits perfectly across all 3 sessions

**SNP Recommendation:**
- Target: 15-20 of the 30 unenrolled children
- Rationale: "70 enrolled children accommodated via 3 daily sessions"
- Budget: Calculated for ~15-20 new enrollments

---

## Common Questions

**Q: What's the difference between "gap" and "service gap"?**

A: 
- **Gap** = Unenrolled children in population (always a concern, SNP targets these)
- **Service Gap** = Can't serve enrolled children even with available sessions (true crisis)

Example:
```
Population: 100
Enrolled: 70
Gap: 30 (need SNP program)
Service Gap: NO (all 70 can be served via sessions)
```

**Q: My CDC has capacity 30 but 50 enrolled - is that a problem?**

A: Depends on sessions:
```
If 2+ sessions available: NO problem
  50 ÷ 30 = 1.67 sessions (fits in 2)

If only 1 session available: YES problem (service gap)
  50 ÷ 30 = 1.67 sessions (doesn't fit in 1)
  → Solution: Add afternoon session or new CDC
```

**Q: How do I set this up?**

A:
1. Go to Admin
2. Click CDC
3. Edit each CDC
4. Set `capacity_per_session` (e.g., 30)
5. Set `sessions_per_day` (e.g., 2 or 3)
6. Save
7. Done! System does the rest.

**Q: Does this affect SNP recommendations?**

A: Only the rationale. SNP still targets unenrolled children, but now it clearly states whether enrollment is already being managed properly via sessions.

---

## At-A-Glance Decision Tree

```
Is enrollment > single-session capacity?
│
├─ NO → All normal ✓
│
└─ YES → Do we have multiple sessions configured?
    │
    ├─ YES → Fits in available sessions? 
    │  │
    │  ├─ YES → All normal, sessions handle it ✓
    │  └─ NO → SERVICE GAP ALERT ⚠️
    │
    └─ NO → Need to add sessions or build new CDC ⚠️
```

---

## API Response Examples

### Gap Analysis Response

```json
{
  "barangay_name": "Barangay Talao-Talao",
  "gap_0_2": 5,
  "gap_3_5": 25,
  "total_gap_0_5": 30,
  "enrollment_rate_0_5": 70.0,
  
  // NEW: Session capacity information
  "enrolled_children_total": 70,
  "cdc_capacity_per_session": 30,
  "sessions_needed_for_enrolled": 3,
  "cdc_has_service_gap": false
}
```

### CDC Response

```json
{
  "name": "Barangay Talao-Talao CDC",
  "max_capacity": 90,
  "current_enrollment": 70,
  
  // NEW: Session configuration
  "capacity_per_session": 30,
  "sessions_per_day": 3,
  
  // Calculated properties available via methods
  // .effective_capacity = 90
  // .sessions_needed = 3
  // .service_gap_exists = false
}
```

---

## Troubleshooting

**Problem:** SNP recommendation still says "service gap" for 70 enrolled, 30/session, 3 sessions

**Solution:** Verify CDC configuration
```
SELECT name, capacity_per_session, sessions_per_day 
FROM core_cdc 
WHERE barangay_id = 1;
```
Ensure `sessions_per_day` is set to 3 (not 1)

---

**Problem:** Gap analysis shows unenrolled but no session info

**Solution:** Check that gap analysis was calculated AFTER CDC configuration
```
python manage.py recalculate_snp_recommendations
```

---

**Problem:** API response doesn't show new fields

**Solution:** Check API version and restart server
```bash
python manage.py collectstatic --noinput
python manage.py runserver
```

---

## Key Takeaway

✅ **Enrollment exceeding capacity = normal (with multiple sessions)**

⚠️ **Service gap = can't fit even with all sessions = truly needs attention**

The system now understands this difference!

---

## For More Details

- Full guide: [CDC_SESSION_CAPACITY_MANAGEMENT.md](CDC_SESSION_CAPACITY_MANAGEMENT.md)
- Implementation: [SESSION_CAPACITY_IMPLEMENTATION.md](SESSION_CAPACITY_IMPLEMENTATION.md)
- System design: [INTEGRATION_SYSTEM_DESIGN.md](INTEGRATION_SYSTEM_DESIGN.md)
