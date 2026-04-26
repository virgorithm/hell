from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from statistics import mean
from typing import Dict, List

from core.models import CDC, ChildrenGapAnalysis, Report, SNPPlanningRecommendation


@dataclass
class EnrollmentObservation:
    label: str
    value: float


class PredictionService:
    """Forecast daycare pressure using current enrollment, report history, and barangay need."""

    FORECAST_YEARS = 4

    @staticmethod
    def generate_predictive_dashboard() -> Dict[str, object]:
        cdcs = list(CDC.objects.select_related('barangay').all())
        current_year = datetime.now().year

        cdc_forecasts = [PredictionService._build_cdc_forecast(cdc, current_year) for cdc in cdcs]
        cdc_forecasts.sort(
            key=lambda item: (
                item['risk_score'],
                item['projected_capacity_gap'],
                item['projected_enrollment_final_year'],
            ),
            reverse=True,
        )

        summary = PredictionService._build_system_summary(cdc_forecasts)
        chart_series = PredictionService._build_chart_series(cdc_forecasts, current_year)

        return {
            'generated_at': datetime.now().isoformat(),
            'forecast_horizon_years': PredictionService.FORECAST_YEARS,
            'summary': summary,
            'assumptions': PredictionService._build_assumptions(cdc_forecasts),
            'chart_series': chart_series,
            'top_risks': cdc_forecasts[:5],
            'cdc_forecasts': cdc_forecasts,
        }

    @staticmethod
    def _build_cdc_forecast(cdc: CDC, current_year: int) -> Dict[str, object]:
        history = PredictionService._get_enrollment_history(cdc)
        gap = ChildrenGapAnalysis.objects.filter(barangay=cdc.barangay).first()
        recommendation = SNPPlanningRecommendation.objects.filter(barangay=cdc.barangay).first()

        current_enrollment = float(cdc.current_enrollment or 0)
        effective_capacity = float(cdc.effective_capacity or cdc.max_capacity or 1)
        utilization = (current_enrollment / effective_capacity * 100) if effective_capacity else 0

        historical_growth = PredictionService._calculate_historical_growth(history)
        demand_pressure = PredictionService._calculate_demand_pressure(gap, recommendation, effective_capacity)
        utilization_pressure = min(0.22, max(0.0, (utilization - 70) / 220))
        stability_adjustment = -0.015 if len(history) >= 3 else 0.0

        projected_growth_rate = max(
            0.01,
            min(
                0.28,
                historical_growth * 0.45 + demand_pressure * 0.40 + utilization_pressure + stability_adjustment,
            ),
        )

        forecast_points = []
        projected_enrollment = current_enrollment

        for offset in range(PredictionService.FORECAST_YEARS + 1):
            year = current_year + offset
            if offset > 0:
                projected_enrollment = projected_enrollment * (1 + projected_growth_rate)
            forecast_points.append(
                {
                    'year': year,
                    'projected_enrollment': round(projected_enrollment, 1),
                    'projected_utilization': round((projected_enrollment / effective_capacity) * 100 if effective_capacity else 0, 1),
                }
            )

        final_projection = forecast_points[-1]['projected_enrollment']
        projected_capacity_gap = max(0.0, final_projection - effective_capacity)
        years_until_capacity = PredictionService._estimate_years_until_capacity(forecast_points, effective_capacity)
        confidence = PredictionService._estimate_confidence(history, gap)
        risk_level, risk_score = PredictionService._classify_risk(
            forecast_points[-1]['projected_utilization'],
            projected_capacity_gap,
            gap,
        )

        return {
            'cdc_id': cdc.id,
            'cdc_name': cdc.name,
            'barangay': cdc.barangay.name if cdc.barangay else 'Unknown',
            'current_enrollment': round(current_enrollment, 1),
            'effective_capacity': round(effective_capacity, 1),
            'current_utilization': round(utilization, 1),
            'projected_growth_rate': round(projected_growth_rate * 100, 1),
            'projected_enrollment_final_year': round(final_projection, 1),
            'projected_capacity_gap': round(projected_capacity_gap, 1),
            'years_until_capacity_breach': years_until_capacity,
            'risk_level': risk_level,
            'risk_score': risk_score,
            'confidence_score': confidence,
            'forecast_points': forecast_points,
            'barangay_need': {
                'total_gap_0_5': gap.total_gap_0_5 if gap else 0,
                'public_cdc_gap_2_4': gap.public_cdc_gap_children_2_4 if gap else 0,
                'vulnerable_unenrolled': gap.vulnerable_children_unenrolled if gap else 0,
                'recommended_snp_enrollment': recommendation.recommended_snp_enrollment if recommendation else 0,
            },
            'drivers': PredictionService._build_driver_notes(
                historical_growth,
                demand_pressure,
                utilization,
                gap,
                recommendation,
            ),
            'assumption_breakdown': {
                'historical_growth_percent': round(historical_growth * 100, 1),
                'demand_pressure_percent': round(demand_pressure * 100, 1),
                'utilization_pressure_percent': round(utilization_pressure * 100, 1),
                'stability_adjustment_percent': round(stability_adjustment * 100, 1),
                'weighted_formula': {
                    'historical_growth_weight': 0.45,
                    'demand_pressure_weight': 0.40,
                    'utilization_pressure_weight': 1.0,
                    'stability_adjustment_weight': 1.0,
                },
            },
            'history': [{'label': item.label, 'value': round(item.value, 1)} for item in history],
        }

    @staticmethod
    def _get_enrollment_history(cdc: CDC) -> List[EnrollmentObservation]:
        reports = (
            Report.objects.filter(cdc=cdc)
            .order_by('year', 'quarter', 'submitted_on')
        )
        history: List[EnrollmentObservation] = []

        for report in reports:
            value = PredictionService._extract_report_enrollment(report)
            if value is None:
                continue
            history.append(
                EnrollmentObservation(
                    label=f"Q{report.quarter} {report.year}",
                    value=float(value),
                )
            )

        if not history:
            history.append(EnrollmentObservation(label='Current', value=float(cdc.current_enrollment or 0)))

        return history[-8:]

    @staticmethod
    def _extract_report_enrollment(report: Report) -> float | None:
        payload = report.payload or {}
        form_data = payload.get('formData', {}) if isinstance(payload, dict) else {}
        candidates = [
            form_data.get('totalChildren'),
            form_data.get('total_children'),
            form_data.get('currentEnrollment'),
            payload.get('totalChildren') if isinstance(payload, dict) else None,
        ]

        for value in candidates:
            if value in (None, ''):
                continue
            try:
                return float(value)
            except (TypeError, ValueError):
                continue
        return None

    @staticmethod
    def _calculate_historical_growth(history: List[EnrollmentObservation]) -> float:
        if len(history) < 2:
            return 0.05

        growth_rates = []
        for previous, current in zip(history, history[1:]):
            if previous.value <= 0:
                continue
            growth_rates.append((current.value - previous.value) / previous.value)

        if not growth_rates:
            return 0.05

        return max(-0.05, min(0.22, mean(growth_rates)))

    @staticmethod
    def _calculate_demand_pressure(
        gap: ChildrenGapAnalysis | None,
        recommendation: SNPPlanningRecommendation | None,
        effective_capacity: float,
    ) -> float:
        if effective_capacity <= 0:
            return 0.03

        total_gap = float(gap.total_gap_0_5 if gap else 0)
        public_gap = float(gap.public_cdc_gap_children_2_4 if gap else 0)
        vulnerable_gap = float(gap.vulnerable_children_unenrolled if gap else 0)
        recommended_snp = float(recommendation.recommended_snp_enrollment if recommendation else 0)

        normalized_pressure = (
            min(total_gap / effective_capacity, 1.5) * 0.40
            + min(public_gap / effective_capacity, 1.5) * 0.35
            + min(vulnerable_gap / effective_capacity, 1.0) * 0.15
            + min(recommended_snp / effective_capacity, 1.0) * 0.10
        )

        return min(0.18, max(0.01, normalized_pressure * 0.12))

    @staticmethod
    def _estimate_years_until_capacity(forecast_points: List[Dict[str, float]], effective_capacity: float) -> int | None:
        for point in forecast_points[1:]:
            if point['projected_enrollment'] > effective_capacity:
                return int(point['year'] - forecast_points[0]['year'])
        return None

    @staticmethod
    def _estimate_confidence(history: List[EnrollmentObservation], gap: ChildrenGapAnalysis | None) -> int:
        history_points = min(len(history), 6) * 10
        gap_points = 20 if gap else 0
        return min(95, 35 + history_points + gap_points)

    @staticmethod
    def _classify_risk(projected_utilization: float, projected_capacity_gap: float, gap: ChildrenGapAnalysis | None) -> tuple[str, int]:
        need_gap = float(gap.public_cdc_gap_children_2_4 if gap else 0)
        vulnerable_gap = float(gap.vulnerable_children_unenrolled if gap else 0)
        score = min(
            100,
            round(
                projected_utilization * 0.45
                + min(projected_capacity_gap, 80) * 0.45
                + min(need_gap, 120) * 0.18
                + min(vulnerable_gap, 40) * 0.12
            ),
        )

        if score >= 85:
            return 'high', score
        if score >= 55:
            return 'medium', score
        return 'low', score

    @staticmethod
    def _build_driver_notes(
        historical_growth: float,
        demand_pressure: float,
        utilization: float,
        gap: ChildrenGapAnalysis | None,
        recommendation: SNPPlanningRecommendation | None,
    ) -> List[str]:
        notes = []
        notes.append(f"Historical enrollment trend contributes about {round(historical_growth * 100, 1)}% annual change.")
        notes.append(f"Barangay demand pressure adds about {round(demand_pressure * 100, 1)}% annual growth pressure.")

        if utilization >= 85:
            notes.append("Current utilization is already near or above the preferred operating threshold.")
        if gap and gap.public_cdc_gap_children_2_4 > 0:
            notes.append(f"Public CDC coverage gap for ages 2-4 is {gap.public_cdc_gap_children_2_4} children.")
        if gap and gap.vulnerable_children_unenrolled > 0:
            notes.append(f"{gap.vulnerable_children_unenrolled} vulnerable children remain unenrolled in this barangay.")
        if recommendation and recommendation.recommended_snp_enrollment > 0:
            notes.append(f"Current SNP recommendation suggests serving {recommendation.recommended_snp_enrollment} additional children.")

        return notes[:4]

    @staticmethod
    def _build_system_summary(cdc_forecasts: List[Dict[str, object]]) -> Dict[str, object]:
        high_risk = [item for item in cdc_forecasts if item['risk_level'] == 'high']
        medium_risk = [item for item in cdc_forecasts if item['risk_level'] == 'medium']
        total_gap = sum(float(item['projected_capacity_gap']) for item in cdc_forecasts)

        top_barangays = []
        seen = set()
        for item in cdc_forecasts:
            if item['barangay'] in seen:
                continue
            top_barangays.append(
                {
                    'barangay': item['barangay'],
                    'cdc_name': item['cdc_name'],
                    'risk_level': item['risk_level'],
                    'projected_capacity_gap': item['projected_capacity_gap'],
                }
            )
            seen.add(item['barangay'])
            if len(top_barangays) == 5:
                break

        return {
            'total_cdcs_forecasted': len(cdc_forecasts),
            'high_risk_cdcs': len(high_risk),
            'medium_risk_cdcs': len(medium_risk),
            'projected_capacity_gap_total': round(total_gap, 1),
            'average_projected_growth_rate': round(
                mean(item['projected_growth_rate'] for item in cdc_forecasts), 1
            ) if cdc_forecasts else 0,
            'highest_risk_cdc': cdc_forecasts[0]['cdc_name'] if cdc_forecasts else None,
            'priority_barangays': top_barangays,
        }

    @staticmethod
    def _build_chart_series(cdc_forecasts: List[Dict[str, object]], current_year: int) -> Dict[str, object]:
        labels = [str(current_year + offset) for offset in range(PredictionService.FORECAST_YEARS + 1)]
        yearly_totals = {label: 0.0 for label in labels}
        yearly_capacity_gap = {label: 0.0 for label in labels}
        yearly_budget = {label: 0.0 for label in labels}
        yearly_snp_demand = {label: 0.0 for label in labels}

        for item in cdc_forecasts:
            effective_capacity = float(item['effective_capacity'] or 0)
            recommended_snp = float(item['barangay_need']['recommended_snp_enrollment'])
            for point in item['forecast_points']:
                label = str(point['year'])
                yearly_totals[label] += float(point['projected_enrollment'])
                yearly_capacity_gap[label] += max(0.0, float(point['projected_enrollment']) - effective_capacity)
                yearly_budget[label] += max(0.0, float(point['projected_enrollment']) - effective_capacity) * 45000
                yearly_snp_demand[label] += recommended_snp * (1 + ((point['year'] - current_year) * 0.04))

        return {
            'labels': labels,
            'enrollment': [round(yearly_totals[label], 1) for label in labels],
            'capacity_gap': [round(yearly_capacity_gap[label], 1) for label in labels],
            'budget_needs': [round(yearly_budget[label], 1) for label in labels],
            'snp_demand': [round(yearly_snp_demand[label], 1) for label in labels],
        }

    @staticmethod
    def _build_assumptions(cdc_forecasts: List[Dict[str, object]]) -> Dict[str, object]:
        history_coverage = round(
            mean(len(item['history']) for item in cdc_forecasts),
            1,
        ) if cdc_forecasts else 0

        return {
            'model_name': 'CSWDO blended operational-demand forecast',
            'forecast_horizon_years': PredictionService.FORECAST_YEARS,
            'drivers': [
                {
                    'name': 'Historical enrollment trend',
                    'description': 'Uses recent CDC report history to estimate the baseline growth direction.',
                    'weight': '45%',
                },
                {
                    'name': 'Barangay demand pressure',
                    'description': 'Uses barangay child-service gaps, public CDC 2-4 gap, vulnerable children, and SNP recommendation levels.',
                    'weight': '40%',
                },
                {
                    'name': 'Current utilization pressure',
                    'description': 'Adds pressure when a center is already operating near or above preferred session-adjusted utilization.',
                    'weight': 'Direct additive factor',
                },
                {
                    'name': 'Stability adjustment',
                    'description': 'Slightly tempers projections when there is enough history to reduce overreaction to a short-term spike.',
                    'weight': 'Direct additive factor',
                },
            ],
            'confidence_method': {
                'description': 'Confidence rises when more report history exists and barangay gap analysis is available.',
                'history_points_rule': 'Up to 6 history points contribute 10 confidence points each.',
                'gap_analysis_bonus': 'A completed barangay gap analysis adds 20 confidence points.',
                'score_range': '35 to 95',
            },
            'data_inputs': {
                'average_history_points_per_cdc': history_coverage,
                'uses_report_history': any(item['history'] for item in cdc_forecasts),
                'uses_gap_analysis': any(item['barangay_need']['public_cdc_gap_2_4'] > 0 or item['barangay_need']['total_gap_0_5'] > 0 for item in cdc_forecasts),
                'uses_snp_recommendations': any(item['barangay_need']['recommended_snp_enrollment'] > 0 for item in cdc_forecasts),
            },
            'limitations': [
                'Forecasts are scenario-based planning signals, not exact child-by-child predictions.',
                'Accuracy depends on timely report submission and realistic CDC enrollment updates.',
                'Areas with thin history will lean more heavily on barangay demand signals than on trend evidence.',
                'Budget projections are indicative planning estimates tied to projected capacity gaps.',
            ],
        }
