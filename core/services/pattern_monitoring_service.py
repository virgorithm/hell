from collections import defaultdict
from statistics import mean

from core.models import CDC, Report
from core.services.analytics_service import compute_performance_score


class PatternMonitoringService:
    """AI-style pattern monitoring based on historical reports and current CDC metrics."""

    @staticmethod
    def generate_monitoring_report() -> dict:
        cdc_reports = []
        all_alerts = []

        for cdc in CDC.objects.select_related('barangay').all():
            report = PatternMonitoringService._analyze_cdc(cdc)
            cdc_reports.append(report)
            all_alerts.extend(report['alerts'])

        all_alerts.sort(key=lambda item: (PatternMonitoringService._severity_rank(item['severity']), item['score']), reverse=True)

        summary = {
            'total_cdcs_analyzed': len(cdc_reports),
            'total_alerts': len(all_alerts),
            'high_severity_alerts': len([item for item in all_alerts if item['severity'] == 'high']),
            'medium_severity_alerts': len([item for item in all_alerts if item['severity'] == 'medium']),
            'low_severity_alerts': len([item for item in all_alerts if item['severity'] == 'low']),
            'top_watchlist': all_alerts[:10],
        }

        return {
            'summary': summary,
            'cdc_reports': sorted(cdc_reports, key=lambda item: len(item['alerts']), reverse=True),
            'system_patterns': PatternMonitoringService._system_patterns(cdc_reports),
        }

    @staticmethod
    def _analyze_cdc(cdc: CDC) -> dict:
        reports = list(Report.objects.filter(cdc=cdc).order_by('year', 'quarter', 'submitted_on'))
        performance = compute_performance_score(cdc)
        quarterly = PatternMonitoringService._build_quarterly_snapshots(cdc, reports)
        alerts = []

        drop_alert = PatternMonitoringService._detect_enrollment_drop(cdc, quarterly)
        if drop_alert:
            alerts.append(drop_alert)

        report_spike_alert = PatternMonitoringService._detect_report_spike(cdc, quarterly)
        if report_spike_alert:
            alerts.append(report_spike_alert)

        inconsistency_alert = PatternMonitoringService._detect_inconsistent_patterns(cdc, quarterly)
        if inconsistency_alert:
            alerts.append(inconsistency_alert)

        decline_alert = PatternMonitoringService._detect_declining_trend(cdc, quarterly)
        if decline_alert:
            alerts.append(decline_alert)

        long_term_alert = PatternMonitoringService._detect_long_term_underperformance(cdc, quarterly, performance)
        if long_term_alert:
            alerts.append(long_term_alert)

        return {
            'cdc_id': cdc.id,
            'cdc_name': cdc.name,
            'barangay': cdc.barangay.name if cdc.barangay_id else 'Unassigned',
            'current_enrollment': cdc.current_enrollment,
            'max_capacity': cdc.max_capacity,
            'current_overall_score': round(performance.overall_score, 2),
            'current_rating': performance.rating,
            'alerts': sorted(alerts, key=lambda item: (PatternMonitoringService._severity_rank(item['severity']), item['score']), reverse=True),
            'quarterly_snapshots': quarterly,
        }

    @staticmethod
    def _build_quarterly_snapshots(cdc: CDC, reports: list) -> list:
        grouped = defaultdict(list)
        for report in reports:
            grouped[(report.year, report.quarter)].append(report)

        snapshots = []
        for (year, quarter), items in sorted(grouped.items()):
            enrollment_values = [value for value in [PatternMonitoringService._extract_enrollment(report) for report in items] if value is not None]
            report_count = len(items)
            on_time_count = len([item for item in items if item.is_on_time])
            complete_count = len([item for item in items if item.is_complete])
            enrollment = enrollment_values[-1] if enrollment_values else None
            enrollment_rate = ((enrollment or 0) / cdc.max_capacity * 100) if enrollment is not None and cdc.max_capacity else 0
            on_time_score = (on_time_count / report_count) * 100 if report_count else 0
            completeness_score = (complete_count / report_count) * 100 if report_count else 0
            overall_score = round((enrollment_rate * 0.4) + (on_time_score * 0.3) + (completeness_score * 0.3), 2)

            snapshots.append({
                'label': f'Q{quarter} {year}',
                'year': year,
                'quarter': quarter,
                'report_count': report_count,
                'on_time_count': on_time_count,
                'complete_count': complete_count,
                'enrollment': enrollment,
                'enrollment_rate': round(enrollment_rate, 2),
                'overall_score': overall_score,
            })

        if not snapshots:
            snapshots.append({
                'label': 'Current',
                'year': None,
                'quarter': None,
                'report_count': 0,
                'on_time_count': 0,
                'complete_count': 0,
                'enrollment': cdc.current_enrollment,
                'enrollment_rate': round((cdc.current_enrollment / cdc.max_capacity * 100), 2) if cdc.max_capacity else 0,
                'overall_score': round((cdc.current_enrollment / cdc.max_capacity * 100) * 0.4, 2) if cdc.max_capacity else 0,
            })

        return snapshots

    @staticmethod
    def _extract_enrollment(report: Report):
        payload = report.payload or {}
        if isinstance(payload, dict):
            direct = payload.get('totalChildren')
            if direct not in [None, '']:
                return PatternMonitoringService._to_number(direct)

            form_data = payload.get('formData')
            if isinstance(form_data, dict):
                nested = form_data.get('totalChildren')
                if nested not in [None, '']:
                    return PatternMonitoringService._to_number(nested)
        return None

    @staticmethod
    def _to_number(value):
        try:
            return float(value)
        except (TypeError, ValueError):
            return None

    @staticmethod
    def _detect_enrollment_drop(cdc: CDC, quarterly: list):
        with_enrollment = [item for item in quarterly if item['enrollment'] is not None]
        if len(with_enrollment) < 2:
            return None

        previous = with_enrollment[-2]['enrollment']
        latest = with_enrollment[-1]['enrollment']
        if previous in [None, 0] or latest is None:
            return None

        drop_pct = ((previous - latest) / previous) * 100
        drop_count = previous - latest
        if drop_pct < 20 or drop_count < 5:
            return None

        severity = 'high' if drop_pct >= 35 else 'medium'
        return PatternMonitoringService._alert(
            cdc,
            'sudden_drop_of_enrollment',
            severity,
            round(drop_pct, 2),
            f'Enrollment dropped from {int(previous)} to {int(latest)} ({round(drop_pct, 1)}%) between the last two reporting periods.',
        )

    @staticmethod
    def _detect_report_spike(cdc: CDC, quarterly: list):
        if len(quarterly) < 3:
            return None

        latest = quarterly[-1]['report_count']
        previous_values = [item['report_count'] for item in quarterly[:-1]]
        baseline = mean(previous_values) if previous_values else 0
        if baseline == 0:
            return None

        spike_ratio = latest / baseline
        if spike_ratio < 1.75 or latest - baseline < 2:
            return None

        severity = 'medium' if spike_ratio < 2.5 else 'high'
        return PatternMonitoringService._alert(
            cdc,
            'unusual_spike_of_reports',
            severity,
            round(spike_ratio * 100, 2),
            f'Report volume spiked to {latest} in the latest period compared with an average of {round(baseline, 1)}.',
        )

    @staticmethod
    def _detect_inconsistent_patterns(cdc: CDC, quarterly: list):
        if len(quarterly) < 3:
            return None

        scores = [item['overall_score'] for item in quarterly]
        changes = [abs(scores[index] - scores[index - 1]) for index in range(1, len(scores))]
        uneven_reports = [item for item in quarterly if item['report_count'] == 0 or item['complete_count'] < item['report_count']]

        if not changes:
            return None

        if max(changes) < 18 and len(uneven_reports) < 2:
            return None

        severity = 'medium' if max(changes) < 30 else 'high'
        return PatternMonitoringService._alert(
            cdc,
            'inconsistent_report_patterns',
            severity,
            round(max(changes), 2),
            'Report quality and performance patterns vary sharply across periods, which may indicate inconsistent reporting or unstable operations.',
        )

    @staticmethod
    def _detect_declining_trend(cdc: CDC, quarterly: list):
        if len(quarterly) < 3:
            return None

        last_three = quarterly[-3:]
        scores = [item['overall_score'] for item in last_three]
        if not (scores[0] > scores[1] > scores[2]):
            return None

        total_drop = scores[0] - scores[2]
        if total_drop < 10:
            return None

        severity = 'high' if total_drop >= 20 else 'medium'
        return PatternMonitoringService._alert(
            cdc,
            'declining_performance_trends',
            severity,
            round(total_drop, 2),
            f'Overall performance declined consistently across the last three periods from {round(scores[0], 1)} to {round(scores[2], 1)}.',
        )

    @staticmethod
    def _detect_long_term_underperformance(cdc: CDC, quarterly: list, performance):
        if len(quarterly) < 3:
            if performance.overall_score >= 60:
                return None
            return PatternMonitoringService._alert(
                cdc,
                'long_term_underperformance',
                'medium',
                round(60 - performance.overall_score, 2),
                f'Current overall score is only {round(performance.overall_score, 1)}, which places the center under review.',
            )

        recent = quarterly[-4:]
        avg_score = mean(item['overall_score'] for item in recent)
        if avg_score >= 60:
            return None

        severity = 'high' if avg_score < 45 else 'medium'
        return PatternMonitoringService._alert(
            cdc,
            'long_term_underperformance',
            severity,
            round(60 - avg_score, 2),
            f'Average performance over the recent reporting periods is {round(avg_score, 1)}, indicating sustained underperformance.',
        )

    @staticmethod
    def _system_patterns(cdc_reports: list) -> list:
        patterns = []
        alert_map = defaultdict(int)

        for report in cdc_reports:
            for alert in report['alerts']:
                alert_map[alert['type']] += 1

        labels = {
            'sudden_drop_of_enrollment': 'Sudden enrollment drop',
            'unusual_spike_of_reports': 'Unusual report spike',
            'inconsistent_report_patterns': 'Inconsistent report pattern',
            'declining_performance_trends': 'Declining performance trend',
            'long_term_underperformance': 'Long-term underperformance',
        }

        for key, count in sorted(alert_map.items(), key=lambda item: item[1], reverse=True):
            patterns.append({
                'type': key,
                'label': labels.get(key, key.replace('_', ' ').title()),
                'affected_cdcs': count,
            })

        return patterns

    @staticmethod
    def _alert(cdc: CDC, alert_type: str, severity: str, score: float, message: str) -> dict:
        return {
            'cdc_id': cdc.id,
            'cdc_name': cdc.name,
            'barangay': cdc.barangay.name if cdc.barangay_id else 'Unassigned',
            'type': alert_type,
            'severity': severity,
            'score': score,
            'message': message,
        }

    @staticmethod
    def _severity_rank(value: str) -> int:
        return {
            'high': 3,
            'medium': 2,
            'low': 1,
        }.get(value, 0)
