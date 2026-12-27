
import os
from dotenv import load_dotenv
from locust import HttpUser, task, between

load_dotenv()


class DocuVaultUser(HttpUser):

    wait_time = between(1, 3)

    def on_start(self):
        # Load test employee credentials from .env
        username = os.getenv("LOCUST_USERNAME")
        password = os.getenv("LOCUST_PASSWORD")

        if not username or not password:
            raise RuntimeError(
                "LOCUST_USERNAME and LOCUST_PASSWORD must be set in .env"
            )

        response = self.client.post(
            "/api/auth/login/",
            json={
                "username": username,
                "password": password
            },
            name="Login"
        )

        if response.status_code == 200:
            token = response.json().get("access")

            if token:
                self.client.headers.update({
                    "Authorization": f"Bearer {token}"
                })
            else:
                response.failure("Access token missing")
                self.stop()
        else:
            response.failure(
                f"Login failed: HTTP {response.status_code}"
            )
            self.stop()

    # 40% - List documents
    @task(40)
    def list_documents(self):
        self.client.get(
            "/api/documents/",
            name="List Documents"
        )

    # 25% - Search documents
    @task(25)
    def search_documents(self):
        self.client.get(
            "/api/documents/",
            params={"search": "report"},
            name="Search Documents"
        )

    # 15% - View document
    @task(15)
    def view_document(self):
        self.client.get(
            "/api/documents/4/",
            name="View Document"
        )

    # 10% - Download document version
    @task(10)
    def download_document(self):
        self.client.get(
            "/api/documents/4/versions/1/download/",
            name="Download Document",
            stream=True
        )

    # 10% - Analytics summary
    @task(10)
    def view_analytics(self):
        self.client.get(
            "/api/analytics/summary/",
            name="Analytics Summary"
        )
