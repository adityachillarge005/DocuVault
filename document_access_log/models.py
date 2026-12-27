from django.db import models
from accounts.models import User    
from documents.models import Document
# Create your models here.
class DocumentAccessLog(models.Model):
    class Action(models.TextChoices):
        VIEW = "VIEW","view"
        DOWNLOAD = "DOWNLOAD","download"
    user = models.ForeignKey(User,on_delete=models.PROTECT)
    document = models.ForeignKey(Document,on_delete=models.PROTECT)
    action = models.CharField(max_length=8,choices=Action.choices)
    accessed_at = models.DateTimeField(auto_now_add=True)
    ip_address = models.GenericIPAddressField(blank=True,null=True)
    user_agent = models.TextField(blank=True)
    status =    models.PositiveSmallIntegerField()
    details = models.JSONField(default=dict,blank=True)

    class Meta:
        constraints=[
            models.CheckConstraint(
                condition = models.Q(action__in=['VIEW','DOWNLOAD']),
                name = 'valid_access_action'
            )
        ]

    def __str__(self):
         return f"{self.user} - {self.document} - {self.action}"