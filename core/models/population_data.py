from django.conf import settings
from django.db import models

class PopulationDataSubmission(models.Model):
    STATUS_CHOICES = (
        ('submitted', 'Submitted by CHO'),
        ('received', 'Received by City Planning'),
        ('sent_to_cswdo', 'Sent to CSWDO'),
        ('received_by_cswdo', 'Received by CSWDO'),
    )

    # Submission metadata
    submitted_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='population_submissions'
    )
    submitted_on = models.DateTimeField(auto_now_add=True)

    # Data content
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    data_file = models.FileField(upload_to='population_data/%Y/%m/', blank=True, null=True)
    data_payload = models.JSONField(default=dict, blank=True)  # Store the actual population data

    # Status tracking
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='submitted')
    status_updated_on = models.DateTimeField(auto_now=True)

    # Processing info
    processed_by_planning = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='processed_population_data'
    )
    processed_on = models.DateTimeField(null=True, blank=True)

    sent_to_cswdo_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='sent_population_data'
    )
    sent_to_cswdo_on = models.DateTimeField(null=True, blank=True)

    received_by_cswdo_on = models.DateTimeField(null=True, blank=True)

    # Analysis results
    analysis_results = models.JSONField(default=dict, blank=True)  # Store analysis data
    total_population = models.IntegerField(default=0)
    age_distribution = models.JSONField(default=dict, blank=True)
    gender_distribution = models.JSONField(default=dict, blank=True)
    barangay_breakdown = models.JSONField(default=dict, blank=True)

    # Data statistics (for display)
    total_records = models.IntegerField(default=0)
    data_sources = models.IntegerField(default=0)  # Number of CHO offices that contributed

    def __str__(self):
        return f"{self.title} - {self.get_status_display()} ({self.submitted_on.date()})"

    class Meta:
        ordering = ['-submitted_on']