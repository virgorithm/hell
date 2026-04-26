# ECCD Standards Gap Checklist

Source basis: `STANDARDS-AND-GUIDELINES-for-CENTER-BASED-FOR-ECCD-PROGRAMS-1.pdf`
Approved date in source: September 10, 2015
Prepared against current repo state on: 2026-04-21

## Purpose

This file turns the ECCD standards PDF into an implementation backlog for this codebase.

It is not a restatement of the PDF alone. It maps each missing or partial standard to:

- current system coverage
- missing data that must become first-class records
- backend files to extend
- API surfaces to add
- frontend screens to update
- benchmark logic that must change after the new data exists

## Current Truth

The repo already supports a partial ECCD-aligned operations layer:

- CDC registration, facilities, services, staffing, licensing, and capacity in `core/models/cdc.py`
- accreditation request and approval flow in `core/views/cdc_view.py`
- feeding program tracking in `core/models/feeding.py`
- basic health aggregate data in `core/models/health.py`
- population, gap analysis, and SNP planning in `core/models/population_data.py` and `core/models/integration.py`
- ECCD-themed benchmark scoring in `core/views/benchmark_view.py`

The repo does not yet store enough evidence to claim full ECCD standards implementation.

Important rule for next work:

- Do not keep adding ECCD evidence only inside `Report.payload`.
- Add first-class models, serializers, viewsets, and detail pages so benchmark scoring can query real records.

## Priority Order

Recommended build order:

1. Area VIII and Area VII permit/evaluation/workflow records
2. Area I child health, nutrition, safety, incident, and child protection records
3. Area IV staffing and qualifications
4. Area V curriculum and child assessment
5. Area II facility safety inspections
6. Area VI family and community linkages
7. Area III classroom interaction observations
8. Update `core/views/benchmark_view.py` only after real evidence exists

## Cross-Cutting Architecture Changes

Create new first-class models under `core/models/` and export them through `core/models/__init__.py`.

Create matching serializers under `core/serializers/` and export them through `core/serializers/__init__.py`.

Create matching viewsets under `core/views/`.

Register new routes in `core/urls.py`.

Add new admin or role pages in `frontend/src/pages/` and link them from:

- `frontend/src/App.js`
- `frontend/src/pages/DaycareCentersPage.jsx`
- `frontend/src/pages/CDCDetailPage.jsx`
- `frontend/src/pages/AccreditationPage.jsx`
- `frontend/src/pages/NationalBenchmarkPage.jsx`

## Area-by-Area Gap Checklist

### Area I: Health, Nutrition, and Safety

Current coverage:

- Partial only.
- `CDC` stores `has_health_services`, `has_feeding_program`, `has_water_supply`, `has_sanitation`, and contact details.
- `HealthNutrition` only stores aggregate counts linked to a `Report`.
- `FeedingProgram` and `FeedingDay` cover feeding scheduling and delivery, not full ECCD nutrition compliance.

Missing standards to digitize:

- per-child health record
- immunization tracking
- vision, hearing, and oral screening results
- growth monitoring
- allergies, dietary restrictions, breastfeeding and feeding notes
- isolation of sick children and medical clearance return workflow
- first aid inventory
- injury and incident reporting
- emergency procedures and drills
- child protection policy, training, and case/referral handling

Exact backend changes:

- Add `core/models/child_health_record.py`
  - `cdc`
  - `child`
  - `immunization_status`
  - `height`
  - `weight`
  - `nutritional_status`
  - `vision_screening_result`
  - `hearing_screening_result`
  - `oral_health_result`
  - `allergies`
  - `dietary_restrictions`
  - `medical_notes`
  - `last_screened_on`
  - `medical_clearance_date`
- Add `core/models/nutrition_service.py`
  - `cdc`
  - `menu_cycle`
  - `posted_menu`
  - `food_safety_notes`
  - `supports_breastfeeding`
  - `special_feeding_accommodations`
- Add `core/models/safety_incident.py`
  - `cdc`
  - `child`
  - `incident_type`
  - `incident_date`
  - `description`
  - `action_taken`
  - `referred_to`
  - `resolved_on`
- Add `core/models/emergency_readiness.py`
  - `cdc`
  - `has_first_aid_kit`
  - `first_aid_kit_checked_on`
  - `fire_safety_equipment_available`
  - `last_drill_date`
  - `drills_this_year`
  - `emergency_contact_name`
  - `emergency_contact_number`
- Add `core/models/child_protection_record.py`
  - `cdc`
  - `written_policy_available`
  - `staff_training_last_date`
  - `parent_orientation_last_date`
  - `case_opened`
  - `case_status`
  - `external_referral_agency`

Exact API changes:

- Add serializers and viewsets for:
  - `ChildHealthRecord`
  - `NutritionService`
  - `SafetyIncident`
  - `EmergencyReadiness`
  - `ChildProtectionRecord`
- Add nested or filtered endpoints by CDC:
  - `/api/child-health-records/?cdc=<id>`
  - `/api/nutrition-services/?cdc=<id>`
  - `/api/safety-incidents/?cdc=<id>`
  - `/api/emergency-readiness/?cdc=<id>`
  - `/api/child-protection-records/?cdc=<id>`

Exact frontend changes:

- Extend `frontend/src/pages/CDCDetailPage.jsx` with a Health and Safety tab or section.
- Add dedicated admin/CDW forms:
  - `CDCHealthSafetyPage.jsx`
  - `ChildHealthRecordForm.jsx`
  - `SafetyIncidentLogPage.jsx`
- Extend `frontend/src/pages/RegularProgramsPage.jsx` so health check scheduling writes to first-class records instead of local-only form state.

Benchmark changes after data exists:

- Replace current Area I bool-only scoring in `core/views/benchmark_view.py` with evidence-based indicators:
  - health records completeness
  - active screening coverage
  - nutrition compliance
  - emergency readiness
  - child protection readiness

### Area II: Physical Environment and Safety

Current coverage:

- Partial only.
- `CDC` stores water, sanitation, electricity, building type, total area, latitude, longitude.

Missing standards to digitize:

- outdoor play area safety
- fencing
- shaded area
- classroom condition inspection
- pest-free status
- hazard storage
- outlet and cord safety
- fire prevention equipment
- accessibility for children with disabilities

Exact backend changes:

- Add `core/models/facility_inspection.py`
  - `cdc`
  - `inspection_date`
  - `outdoor_play_area_available`
  - `outdoor_area_fenced`
  - `shaded_outdoor_area`
  - `classroom_clean`
  - `well_lighted`
  - `well_ventilated`
  - `hazardous_materials_secured`
  - `electrical_outlets_secured`
  - `fire_equipment_available`
  - `accessible_for_disability`
  - `inspector`
  - `notes`
- Consider adding a few stable CDC-level fields in `core/models/cdc.py`:
  - `has_outdoor_play_area`
  - `is_accessible`
  - `has_fire_safety_equipment`

Exact API changes:

- Add serializer and viewset for `FacilityInspection`.
- Add CDC detail endpoint aggregation so the latest inspection is visible in one payload.

Exact frontend changes:

- Extend `frontend/src/pages/CDCRegistrationForm.jsx` for stable facility fields.
- Add `CDCFacilityInspectionPage.jsx` for recurring inspections.
- Surface latest inspection status in `frontend/src/pages/DaycareCentersPage.jsx` and `frontend/src/pages/CDCDetailPage.jsx`.

Benchmark changes after data exists:

- Update Area II indicators in `core/views/benchmark_view.py` from static documentation checks to latest-inspection compliance checks.

### Area III: Interactions and Relationships

Current coverage:

- Not implemented as first-class evidence.
- Benchmark currently marks this as data-needed.

Missing standards to digitize:

- staff warmth and responsiveness
- peer interaction quality
- mother tongue use
- inclusion and non-discrimination
- positive discipline
- support for independence and decision-making

Exact backend changes:

- Add `core/models/classroom_observation.py`
  - `cdc`
  - `observation_date`
  - `observer`
  - `staff_child_interaction_score`
  - `peer_interaction_score`
  - `mother_tongue_used`
  - `positive_discipline_observed`
  - `inclusive_practice_observed`
  - `child_independence_supported`
  - `notes`
- Optional second model if deeper evidence is needed:
  - `core/models/behavior_policy.py`
  - `written_positive_discipline_policy`
  - `staff_oriented_on_policy`

Exact API changes:

- Add serializer and viewset for `ClassroomObservation`.
- Add filtered endpoint by CDC and date range.

Exact frontend changes:

- Add `ClassroomObservationPage.jsx` for supervisors or staff.
- Show latest interaction observation summary in `frontend/src/pages/CDCDetailPage.jsx`.

Benchmark changes after data exists:

- Activate Area III scoring in `core/views/benchmark_view.py`.
- Remove current blanket data gap status when at least one valid observation exists.

### Area IV: Staff Qualifications, Development, and Continuing Education

Current coverage:

- Partial only.
- `CDC` stores `total_staff`, `qualified_caregivers`, `volunteers`, `assigned_cdw`.

Missing standards to digitize:

- named staff roster
- role and employment type
- education credentials
- ECCD training history
- health clearance and character/reference checks
- volunteer and intern orientation
- in-service training
- annual evaluation
- confidential personnel file checklist

Exact backend changes:

- Add `core/models/staff_member.py`
  - `cdc`
  - `full_name`
  - `role`
  - `employment_type`
  - `is_active`
  - `date_hired`
  - `education_level`
  - `field_of_study`
  - `has_eccd_training`
  - `experience_with_children_years`
  - `medical_clearance_date`
  - `nbi_or_barangay_clearance_verified`
- Add `core/models/staff_training_record.py`
  - `staff_member`
  - `training_title`
  - `training_type`
  - `date_completed`
  - `provider`
  - `certificate_file`
- Add `core/models/staff_evaluation.py`
  - `staff_member`
  - `evaluation_date`
  - `evaluator`
  - `rating`
  - `feedback`
  - `follow_up_actions`
- Add `core/models/personnel_file_checklist.py`
  - `staff_member`
  - `resume_on_file`
  - `credentials_on_file`
  - `references_verified`
  - `medical_records_on_file`
  - `training_records_on_file`
  - `annual_evaluation_on_file`
  - `attendance_records_on_file`
  - `policy_acknowledgement_on_file`

Exact API changes:

- Add serializers and viewsets for all staffing entities.
- Add `/api/staff-members/?cdc=<id>` and related nested filters.

Exact frontend changes:

- Add `CDCStaffingPage.jsx`.
- Add staff roster and training table to `frontend/src/pages/CDCDetailPage.jsx`.
- Add staffing summary cards to `frontend/src/pages/DaycareCentersPage.jsx` if needed later.

Benchmark changes after data exists:

- Update Area IV scoring in `core/views/benchmark_view.py` so it measures staff qualifications, documented training, and personnel file completeness instead of only counts.

### Area V: Curriculum, Instruction, and Assessment

Current coverage:

- Partial only.
- Benchmark uses report recency and completeness as a proxy.
- There is no first-class curriculum or authentic child assessment model.

Missing standards to digitize:

- NELF/ELDS alignment
- written curriculum plan
- play-based activity areas
- daily program schedule
- special-needs adaptations
- observation-based assessment
- portfolios and checklists
- staff ratio rule `1:10`, max `1:25` with assistant
- minimum two adults trained in health/nutrition/emergency procedures
- current written staff schedule

Exact backend changes:

- Add `core/models/curriculum_plan.py`
  - `cdc`
  - `school_year`
  - `nelf_aligned`
  - `elds_aligned`
  - `play_based`
  - `daily_schedule`
  - `activity_areas_description`
  - `special_needs_adaptations`
  - `parent_shared`
- Add `core/models/child_assessment_record.py`
  - `child`
  - `assessment_date`
  - `assessment_method`
  - `domain`
  - `observation_notes`
  - `checklist_result`
  - `portfolio_entry_reference`
  - `assessed_by`
- Add `core/models/staff_schedule.py`
  - `cdc`
  - `effective_from`
  - `schedule_payload`
  - `two_trained_adults_available`
- Add stable ratio support to `core/models/cdc.py`
  - `teacher_count`
  - `assistant_count`
  - `trained_adult_count`

Exact API changes:

- Add serializers and viewsets for:
  - `CurriculumPlan`
  - `ChildAssessmentRecord`
  - `StaffSchedule`
- Extend CDC detail serializer if you want summary indicators on one screen.

Exact frontend changes:

- Add `CDCCurriculumPage.jsx`.
- Add `ChildAssessmentPage.jsx` or adapt `frontend/src/pages/SpecialNeedsAssessmentPage.jsx` into a generic authentic-assessment module instead of a one-off checklist page.
- Show ratio compliance and trained-adult availability in `frontend/src/pages/CDCDetailPage.jsx`.

Benchmark changes after data exists:

- Replace report proxy indicators in Area V with:
  - curriculum plan present
  - NELF/ELDS alignment present
  - authentic child assessment records present
  - ratio compliance against real staffing roster
  - trained adult coverage

### Area VI: Family Involvement and Community Linkages

Current coverage:

- Partial only.
- `contact_person`, `contact_number`, and `volunteers` are weak proxies.

Missing standards to digitize:

- parent orientation and meeting records
- parent participation in planning and child assessment
- committee participation
- outreach activities
- partner organizations and referral partners
- cultural exposure or community engagement activities

Exact backend changes:

- Add `core/models/family_engagement.py`
  - `cdc`
  - `activity_type`
  - `activity_date`
  - `title`
  - `participants_count`
  - `parent_participation`
  - `notes`
- Add `core/models/community_partner.py`
  - `cdc`
  - `partner_name`
  - `partner_type`
  - `contact_person`
  - `contact_number`
  - `service_area`
  - `active`
- Add `core/models/family_communication_log.py`
  - `cdc`
  - `child`
  - `communication_date`
  - `communication_type`
  - `summary`

Exact API changes:

- Add serializers and viewsets for all family/community records.

Exact frontend changes:

- Add `CDCFamilyLinkagesPage.jsx`.
- Show latest parent meetings and partner agencies in `frontend/src/pages/CDCDetailPage.jsx`.

Benchmark changes after data exists:

- Replace Area VI proxy checks in `core/views/benchmark_view.py` with actual family engagement counts and active community linkage evidence.

### Area VII: Leadership, Program Management, and Support

Current coverage:

- Partial only.
- `CDC` covers some identity and supervision fields.
- No first-class improvement plans, supervisory visit logs, referral records, or confidential records checklists.

Missing standards to digitize:

- authority to operate document set
- three-year improvement plan
- annual work and financial plan
- center report card or annual accomplishment report
- supervisory visits and feedback
- child records confidentiality workflow
- referral procedures and follow-up
- hiring workflow and required staff documents

Exact backend changes:

- Add `core/models/center_plan.py`
  - `cdc`
  - `plan_type`
  - `start_date`
  - `end_date`
  - `status`
  - `document_file`
  - `summary`
- Add `core/models/supervisory_visit.py`
  - `cdc`
  - `visit_date`
  - `supervisor`
  - `findings`
  - `recommendations`
  - `follow_up_due`
- Add `core/models/referral_record.py`
  - `cdc`
  - `child`
  - `referral_type`
  - `referred_to`
  - `referral_date`
  - `follow_up_date`
  - `status`
  - `notes`
- Add `core/models/authority_document.py`
  - `cdc`
  - `document_type`
  - `document_number`
  - `issued_on`
  - `expires_on`
  - `file`
  - `verified_by`

Exact API changes:

- Add serializers and viewsets for plans, visits, referrals, and authority documents.
- Add CDC summary aggregation for current active plan and latest supervisory visit.

Exact frontend changes:

- Add `CDCManagementPage.jsx`.
- Add uploads and tracker widgets in `frontend/src/pages/CDCDetailPage.jsx`.
- Extend `frontend/src/pages/AccreditationPage.jsx` to show whether required authority and plan documents are complete before review.

Benchmark changes after data exists:

- Update Area VII scoring in `core/views/benchmark_view.py` to use plans, visits, referrals, and authority documents instead of establishment date and last update timestamps.

### Area VIII: Registration, Evaluation, Permit, and Recognition

Current coverage:

- Partial only.
- Current flow tracks accreditation status and license validity, but not the full ECCD permit and recognition lifecycle.

Important distinction to keep:

- `accreditation_status` in the current repo is not yet a full ECCD permit and recognition workflow.
- ECCD recognition levels and annual evaluation records must be stored separately.

Missing standards to digitize:

- permit application
- inspection result
- permit outcome
- temporary permit
- permit validity period
- annual internal evaluation
- internal assessment
- external assessment
- recognition decision and level
- corrective action for non-compliance

Exact backend changes:

- Add `core/models/permit_record.py`
  - `cdc`
  - `application_date`
  - `permit_type`
  - `status`
  - `issued_on`
  - `expires_on`
  - `is_temporary`
  - `inspection_report_file`
  - `issued_by`
- Add `core/models/annual_evaluation.py`
  - `cdc`
  - `school_year`
  - `evaluation_date`
  - `stakeholder_inputs_summary`
  - `strengths`
  - `areas_for_improvement`
  - `document_file`
- Add `core/models/recognition_assessment.py`
  - `cdc`
  - `assessment_type`
  - `assessment_date`
  - `assessor`
  - `result`
  - `recognition_level`
  - `valid_until`
  - `notes`
- Add `core/models/compliance_action.py`
  - `cdc`
  - `source_assessment`
  - `action_required`
  - `due_date`
  - `status`

Exact API changes:

- Add serializers and viewsets for:
  - `PermitRecord`
  - `AnnualEvaluation`
  - `RecognitionAssessment`
  - `ComplianceAction`
- Consider replacing current `accredit()` action with a richer workflow once these entities exist, or keep it for legacy compatibility and build a new permit/recognition module beside it.

Exact frontend changes:

- Add `CDCEvaluationPage.jsx` and `CDCPermitRecognitionPage.jsx`.
- Extend `frontend/src/pages/AccreditationPage.jsx` so reviewers can see:
  - latest permit
  - latest annual evaluation
  - latest internal assessment
  - latest external assessment
  - recognition level
  - open corrective actions

Benchmark changes after data exists:

- Replace the current Area VIII proxy checks in `core/views/benchmark_view.py` with evidence from permit, evaluation, and recognition records.

## Existing Files That Should Be Updated

These files should be updated once the new models are introduced:

- `core/models/__init__.py`
- `core/serializers/__init__.py`
- `core/urls.py`
- `core/views/benchmark_view.py`
- `core/serializers/cdc_serializer.py`
- `core/views/cdc_view.py`
- `frontend/src/App.js`
- `frontend/src/pages/DaycareCentersPage.jsx`
- `frontend/src/pages/CDCDetailPage.jsx`
- `frontend/src/pages/AccreditationPage.jsx`
- `frontend/src/pages/NationalBenchmarkPage.jsx`

## Suggested First Implementation Slice

If implementation starts immediately, the best first slice is:

1. `PermitRecord`
2. `AnnualEvaluation`
3. `AuthorityDocument`
4. `SupervisoryVisit`
5. `ChildHealthRecord`
6. `EmergencyReadiness`
7. `StaffMember`

Reason:

- this unlocks the most critical permit/compliance workflows
- it creates real benchmark evidence in Areas I, IV, VII, and VIII
- it keeps the first migration set manageable

## Benchmark Refactor Rule

Do not expand benchmark scores first.

Correct order:

1. store real compliance evidence
2. expose it in APIs and detail pages
3. update benchmark scoring rules
4. update dashboard language so it no longer says data is missing for those indicators

## Acceptance Standard for “Fully Implemented”

This repo should only be described as fully implementing the ECCD standards when:

- each of the 8 standard areas has first-class evidence records
- permit and recognition workflows are stored separately from simple accreditation flags
- child, staff, safety, curriculum, family, management, and evaluation records are queryable by CDC
- benchmark scoring uses real evidence, not placeholder or proxy booleans
- UI pages let authorized users create, review, and monitor those records end-to-end
