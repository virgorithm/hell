from django.conf import settings
from django.db import models
from .cdc import CDC

class Child(models.Model):
    cdc = models.ForeignKey(CDC, on_delete=models.CASCADE)

    name = models.CharField(max_length=150)
    age = models.IntegerField()

    is_special_needs = models.BooleanField(default=False)

    def __str__(self):
        return self.name