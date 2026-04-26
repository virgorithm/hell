from django.conf import settings
from django.db import models
from .cdc import CDC
from core.report_definitions import REPORT_TYPE_CHOICES

class Report(models.Model):
    cdc = models.ForeignKey(CDC, on_delete=models.CASCADE)

    submitted_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE
    )
    report_type = models.CharField(max_length=20, choices=REPORT_TYPE_CHOICES, default='form6')
    title = models.CharField(max_length=255, blank=True)
    summary = models.TextField(blank=True)
    attachment = models.FileField(upload_to='reports/%Y/%m/', blank=True, null=True)
    pdf_attachment = models.FileField(upload_to='reports/%Y/%m/', blank=True, null=True)
    payload = models.JSONField(default=dict, blank=True)

    quarter = models.IntegerField()
    year = models.IntegerField()

    submitted_on = models.DateTimeField(auto_now_add=True)

    is_complete = models.BooleanField(default=False)
    is_on_time = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.get_report_type_display()} - {self.cdc.name} - Q{self.quarter} {self.year}"
