from rest_framework.decorators import api_view
from rest_framework.response import Response
from core.models import CDC

@api_view(['GET'])
def heatmap_data(request):
    data = CDC.objects.select_related('barangay', 'barangay__gap_analysis').all()

    result = []
    for cdc in data:
        gap_analysis = getattr(cdc.barangay, 'gap_analysis', None) if cdc.barangay else None
        max_capacity = cdc.max_capacity or 0
        session_capacity = cdc.capacity_per_session or max_capacity or 1
        sessions_per_day = cdc.sessions_per_day or 1
        effective_capacity = cdc.effective_capacity or max_capacity or 1
        enrollment = cdc.current_enrollment or 0
        utilization = (enrollment / effective_capacity) * 100 if effective_capacity > 0 else 0
        enrollment_gap_0_5 = gap_analysis.total_gap_0_5 if gap_analysis else 0
        public_cdc_gap_2_4 = gap_analysis.public_cdc_gap_children_2_4 if gap_analysis else 0
        vulnerable_gap = gap_analysis.vulnerable_children_unenrolled if gap_analysis else 0
        working_children_gap = gap_analysis.working_children_unenrolled if gap_analysis else 0
        enrollment_rate_0_5 = gap_analysis.enrollment_rate_0_5 if gap_analysis else 0

        need_score = (
            min(public_cdc_gap_2_4, 120) * 0.45
            + min(enrollment_gap_0_5, 160) * 0.30
            + min(vulnerable_gap, 80) * 0.20
            + min(working_children_gap, 40) * 0.05
        )
        need_score = round(min(100, need_score), 1)

        if need_score >= 70:
            need_level = "critical"
        elif need_score >= 35:
            need_level = "elevated"
        else:
            need_level = "watch"

        if cdc.service_gap_exists:
            status = "service_gap"
        elif utilization >= 85:
            status = "near_capacity"
        else:
            status = "stable"
        
        result.append({
            "id": cdc.id,
            "name": cdc.name,
            "barangay": cdc.barangay.name if cdc.barangay else "Unknown",
            "lat": cdc.latitude,
            "lng": cdc.longitude,
            "enrollment": enrollment,
            "capacity": max_capacity,
            "capacity_per_session": session_capacity,
            "sessions_per_day": sessions_per_day,
            "effective_capacity": effective_capacity,
            "sessions_needed": cdc.sessions_needed,
            "available_slots": max(effective_capacity - enrollment, 0),
            "excess_children": max(enrollment - effective_capacity, 0),
            "utilization": round(utilization, 1),
            "status": status,
            "status_label": (
                "Service Gap"
                if status == "service_gap"
                else "Near Capacity"
                if status == "near_capacity"
                else "Stable Capacity"
            ),
            "can_accommodate_all": cdc.can_accommodate_all,
            "barangay_gap": {
                "total_gap_0_5": enrollment_gap_0_5,
                "public_cdc_gap_2_4": public_cdc_gap_2_4,
                "vulnerable_unenrolled": vulnerable_gap,
                "working_children_unenrolled": working_children_gap,
                "enrollment_rate_0_5": enrollment_rate_0_5,
                "cdc_has_service_gap": gap_analysis.cdc_has_service_gap if gap_analysis else False,
            },
            "need_score": need_score,
            "need_level": need_level,
        })

    return Response(result)
