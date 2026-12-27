from .models import DocumentAccessLog

def log_document_access(request, document, action, status_code,details = None):
    user = request.user
    ip_address = request.META.get("REMOTE_ADDR")
    browser_client_info = request.META.get("HTTP_USER_AGENT","")
    if details is None:
        details = {}
    DocumentAccessLog.objects.create(
        user = user,   
        document = document,
        action = action,ip_address = ip_address,
        user_agent = browser_client_info,
        status = status_code,
        details = details
    )