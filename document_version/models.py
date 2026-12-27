from django.db import models
from documents.models import Document
from django.conf import settings

# Create your models here.


class DocumentVersion(models.Model):

    class Filetype(models.TextChoices):
        PDF = "PDF","pdf"
        DOCX = "DOCX","word document"
        TEXT = "TEXT","text file"
    document = models.ForeignKey(Document,on_delete=models.PROTECT)
    uploaded_by = models.ForeignKey(settings.AUTH_USER_MODEL,on_delete=models.PROTECT)
    version_number = models.PositiveIntegerField()
    original_filename = models.CharField(max_length=255,blank=False)
    file_path = models.FileField(upload_to='documents/uploads/')
    file_type = models.CharField(max_length=4,choices=Filetype.choices)
    file_size = models.PositiveBigIntegerField()
    extracted_text = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["document", "version_number"],
                name="unique_document_version"
            ),
            models.CheckConstraint(
                condition=models.Q(version_number__gt=0),
                name="version_number_greater_than_zero"
            )
        ]

    def __str__(self):
        return f"{self.document.title} - V{self.version_number}"
    