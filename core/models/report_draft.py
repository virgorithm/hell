from django.conf import settings
from django.db import models

from .cdc import CDC
from core.report_definitions import REPORT_TYPE_CHOICES


class ReportDraft(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='report_drafts',
    )
    cdc = models.ForeignKey(
        CDC,
        on_delete=models.CASCADE,
        related_name='report_drafts',
    )
    report_type = models.CharField(max_length=20, choices=REPORT_TYPE_CHOICES, default='form6')
    title = models.CharField(max_length=255, blank=True)
    payload = models.JSONField(default=dict, blank=True)
    quarter = models.IntegerField(default=1)
    year = models.IntegerField(default=2026)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-updated_at']
        constraints = [
            models.UniqueConstraint(
                fields=['user', 'cdc', 'report_type', 'quarter', 'year'],
                name='unique_report_draft_per_period',
            ),
        ]

    def __str__(self):
        return f"Draft {self.get_report_type_display()} - {self.cdc.name} - Q{self.quarter} {self.year}"
