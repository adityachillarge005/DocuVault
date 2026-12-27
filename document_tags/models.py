from django.db import models
from documents.models import Document
from tags.models import Tag
# Create your models here.
class DocumentTag(models.Model):
    document = models.ForeignKey(Document,on_delete=models.PROTECT)
    tag = models.ForeignKey(Tag,on_delete=models.PROTECT)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields = ['document','tag'],
                name = "unique_documentation_tag"
            )
        ]

    def __str__(self):
        return f"{self.document}->{self.tag}"
