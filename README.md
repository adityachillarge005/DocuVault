# DocuVault

A PostgreSQL-powered internal document management and retrieval system built with **Python, Django, Django REST Framework**, and a custom **Swiss-inspired enterprise frontend** (HTML5, CSS3, Vanilla JavaScript, Django Templates).

DocuVault allows employees to upload, organize, version, search, retrieve, and download documents (`PDF`, `DOCX`, and `TXT`), backed by automatic text extraction, PostgreSQL full-text search ranking, role-based access control, access audit logging, and usage analytics.

---

## Screenshots

### Sign In
![DocuVault Login](screenshot/login.jpg)

### Dashboard
![DocuVault Dashboard](screenshot/dashboard.png)

### Documents Library
![DocuVault Documents Library](screenshot/documents.png)

### Upload Document
![DocuVault Upload Document](screenshot/upload.png)

### Categories & Tags Management
| Categories | Tags |
| :---: | :---: |
| ![DocuVault Categories](screenshot/categories.png) | ![DocuVault Tags](screenshot/tags.png) |

### Analytics
![DocuVault Analytics](screenshot/analytics.png)

### Admin Panel & Access Audit Log
![DocuVault Admin Panel](screenshot/admin-panel.png)

---

## Features

### Backend (Django + DRF + PostgreSQL)
- **JWT Authentication & Token Blacklisting** — Registration, login, token refresh (`5m` access / `1d` refresh), `/me/` profile lookup, and logout token blacklisting via `djangorestframework-simplejwt`.
- **Role-Based Access Control** — `ADMIN` and `EMPLOYEE` roles enforced on the backend (`IsAdmin` and `IsEmployee` permissions).
- **Document Upload & Text Extraction** — Multipart uploads for `.pdf` (`PyMuPDF`), `.docx` (`python-docx`, paragraphs & tables), and `.txt` (UTF-8) with atomic database transactions.
- **Document Versioning** — Sequential version history (`v1`, `v2`, …) with row-level locking (`select_for_update()`), per-version download, and preserved extracted text.
- **Search & PostgreSQL Full-Text Search** — Metadata search (`title`/`description`), category & file-type filtering (`PDF`, `DOCX`, `TEXT`), sorting, pagination, and ranked PostgreSQL full-text search (`SearchVector`, `SearchQuery`, `SearchRank`).
- **Taxonomy Management** — Categories and tags with Admin CRUD and owner/Admin tag assignment & removal.
- **Soft Deletion** — Preserves document history and access logs while hiding deleted documents from listings and search.
- **Access Audit Logging** — Automatically records `VIEW` and `DOWNLOAD` events with user, document, HTTP status, IP address, user agent, and JSON details.
- **Analytics Endpoints** — Total active document count, category distribution, most active uploaders, most viewed documents, most downloaded documents, and monthly upload trends.

### Frontend (HTML5, CSS3, Vanilla JS, Django Templates)
- **Zero Frontend Frameworks** — Built strictly with semantic HTML5, modular CSS design tokens, and organized Vanilla JavaScript.
- **Swiss-Inspired Enterprise UI** — Clean light theme (`#F7F8FA` / `#FFFFFF` / `#F1F3F5`, `#2457C5` accent), Inter typography, hairline borders, compact `56px` horizontal top navigation with mobile dropdown, `40px` controls (`6px` radius), and responsive layouts across desktop (`1440px`), tablet (`768px`), and mobile (`375px`).
- **Dedicated API Layer** (`static/js/api.js`) — Single-flight silent JWT refresh queue for seamless expired-token recovery, normalized error handling, `FormData` uploads, and authenticated blob downloads.
- **Dependency-Free Charts** (`static/js/charts.js`) — Crisp inline SVG line/area, bar, donut, and horizontal bar visualizations with interactive hover tooltips.
- **Security & UX** — XSS-safe HTML escaping, confirmation modals, inline validation feedback, toast notifications, loading skeletons, and role-aware navigation.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Backend** | Python, Django `6.1.4`, Django REST Framework `3.18.3` |
| **Authentication** | `djangorestframework-simplejwt` `5.5.1` (with `token_blacklist`) |
| **Database** | PostgreSQL (`psycopg` `3.3.10`) with Full-Text Search |
| **Text Extraction** | `PyMuPDF` (`pymupdf` `2.2`), `python-docx` `1.2.0` |
| **Frontend** | HTML5, CSS3, Vanilla JavaScript, Django Templates, Static Files |
| **Load Testing** | Locust (`locustfile.py`) |

---

## Project Structure

```text
DocuVault/
├── accounts/                 # Custom User model (ADMIN/EMPLOYEE), JWT auth & permissions
├── analytics/                # SQL-based document & access analytics API
├── categories/               # Document categories API
├── config/                   # Django settings, WSGI/ASGI & URL routing
├── document_access_log/      # VIEW/DOWNLOAD audit log model & admin API
├── document_tags/            # Document-to-tag assignment API
├── document_version/         # Versioned file metadata & extracted text model
├── documents/                # Upload, list, search, full-text search, download & soft delete
├── tags/                     # Workspace tags API
├── screenshot/               # UI screenshots used in this README
├── static/
│   ├── css/                  # tokens.css, base.css, layout.css, pages.css, style.css
│   ├── img/                  # Editorial visual asset for auth pages
│   └── js/
│       ├── api.js            # Centralized DRF API client & JWT refresh manager
│       ├── app.js            # Top navigation & logout wiring
│       ├── auth.js           # Auth guards, role visibility, login/register controllers
│       ├── charts.js         # Vanilla SVG chart components
│       ├── ui.js             # Escaping, modals, toasts, formatters, icons
│       └── pages/            # Per-page controllers (dashboard, documents, upload, etc.)
├── templates/                # Django HTML templates for all screens
├── locustfile.py             # Locust load-testing script
├── manage.py
└── requirements.txt
```

---

## API Overview

| Group | Method & Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| **Auth** | `POST /api/auth/register/` | Public | Register employee account |
| | `POST /api/auth/login/` | Public | Obtain JWT access & refresh pair |
| | `POST /api/auth/token/refresh/` | Public | Refresh access token |
| | `GET /api/auth/me/` | Authenticated | Current user profile & role |
| | `POST /api/auth/logout/` | Authenticated | Blacklist refresh token |
| **Documents** | `GET /api/documents/` | Employee/Admin | Paginated list (`search`, `fulltext`, `category`, `file_type`, `ordering`, `page`, `page_size`) |
| | `POST /api/documents/upload/` | Employee/Admin | Upload document (`multipart/form-data`, field: `file_path`) |
| | `GET /api/documents/<id>/` | Employee/Admin | Retrieve metadata (logs `VIEW`) |
| | `DELETE /api/documents/delete/<id>/` | Owner/Admin | Soft-delete document |
| | `GET /api/documents/<id>/versions/` | Employee/Admin | Version history list |
| | `POST /api/documents/<id>/versions/` | Owner/Admin | Upload new document version |
| | `GET /api/documents/<id>/versions/<version_number>/download/` | Employee/Admin | Download version (logs `DOWNLOAD`) |
| | `GET /api/documents/<id>/tags/` | Employee/Admin | List tags assigned to document |
| | `POST /api/documents/<id>/tags/` | Owner/Admin | Assign tags (`{"tags": [id, ...]}`) |
| | `DELETE /api/documents/<id>/tags/<tag_id>/` | Owner/Admin | Remove tag from document |
| **Categories** | `GET /api/categories/` | Employee/Admin | List categories |
| | `POST/PATCH/DELETE /api/categories/[<id>/]` | Admin | Manage categories |
| **Tags** | `GET /api/tags/` | Employee/Admin | List tags |
| | `POST/PATCH/DELETE /api/tags/[<id>/]` | Admin | Manage tags |
| **Analytics** | `GET /api/analytics/summary/` | Authenticated | Active document count |
| | `GET /api/analytics/category_based/` | Authenticated | Document count per category |
| | `GET /api/analytics/user_active/` | Authenticated | Active documents per uploader |
| | `GET /api/analytics/most_viewed/` | Authenticated | Most viewed documents |
| | `GET /api/analytics/most_downloaded/` | Authenticated | Most downloaded documents |
| | `GET /api/analytics/monthly_trends/` | Authenticated | Monthly upload trend |
| **Audit Logs** | `GET /api/accesslog/` | Admin | Access log history |

### Frontend Routes
- `/` → redirects to `/dashboard/`
- `/login/` · `/register/`
- `/dashboard/` · `/documents/` · `/documents/upload/` · `/documents/<id>/`
- `/categories/` · `/tags/` · `/analytics/` · `/admin-panel/`
- Django admin remains available at `/admin/`

---

## Load Testing & Performance Evaluation

### 1. Load Testing Overview

DocuVault's REST API was evaluated with **Locust `2.48.0`** against the local Django development server backed by PostgreSQL. Three test runs were executed at **10, 25, and 50 concurrent simulated users**, exercising JWT authentication, document listing, metadata search, document retrieval, version download, and analytics summary endpoints.

> **Scope note:** All recorded runs were executed against the local development server (`http://127.0.0.1:8000`). These figures represent an initial local evaluation of API responsiveness and request reliability — **not** a production deployment benchmark or proof of unlimited scalability.

### 2. Testing Objectives

1. Evaluate API responsiveness under concurrent authenticated requests.
2. Observe how average response time changes as simulated concurrency increases from 10 to 50 users.
3. Verify request processing reliability under concurrent load.
4. Check whether the API produces failed requests across the tested workloads.
5. Exercise core document management, file download, and analytics summary endpoints together.

### 3. Testing Environment and Configuration

| Parameter | Recorded Configuration |
| :--- | :--- |
| **Load testing tool** | Locust `2.48.0` |
| **Application framework** | Django REST Framework |
| **Database** | PostgreSQL |
| **Authentication** | JWT (Bearer access token) |
| **Base URL** | `http://127.0.0.1:8000` |
| **Environment** | Local development |
| **Simulated concurrent users** | `10`, `25`, and `50` |
| **Wait time between tasks** | `1–3` seconds (`between(1, 3)`) |
| **Maximum tested concurrency** | `50` users |

*Hardware specifications (CPU/RAM), operating system details, database tuning parameters, Locust spawn rate, and test durations were not recorded and are intentionally omitted.*

### 4. API Endpoints Tested

The Locust workload (`locustfile.py`) exercised the following six endpoints:

| Method & Endpoint | Locust Task Name | Weight | Purpose |
| :--- | :--- | :---: | :--- |
| `POST /api/auth/login/` | `Login` | `on_start` | Obtain JWT access token once per simulated user |
| `GET /api/documents/` | `List Documents` | `40%` | Retrieve active documents list |
| `GET /api/documents/?search=report` | `Search Documents` | `25%` | Filter documents by metadata keyword |
| `GET /api/documents/4/` | `View Document` | `15%` | Retrieve single document metadata |
| `GET /api/documents/4/versions/1/download/` | `Download Document` | `10%` | Stream and download a specific document version |
| `GET /api/analytics/summary/` | `Analytics Summary` | `10%` | Compute and return active document count |

*(Weights reflect `@task(...)` definitions in [locustfile.py](locustfile.py). No other endpoints were claimed in this workload.)*

### 5. Load Testing Scenarios

1. **Scenario 1 — User Authentication (`POST /api/auth/login/`):** Each simulated user loads credentials from `.env` (`LOCUST_USERNAME`, `LOCUST_PASSWORD`), authenticates once in `on_start()`, and attaches the returned JWT access token as a `Bearer` header for all subsequent requests.
2. **Scenario 2 — Document Listing (`GET /api/documents/`):** Retrieves the list of active documents to exercise authenticated database retrieval and serialization.
3. **Scenario 3 — Document Search (`GET /api/documents/?search=...`):** Runs metadata search queries (`search=report`) across document titles and descriptions to evaluate search responsiveness under concurrency.
4. **Scenario 4 — Document Retrieval (`GET /api/documents/{id}/`):** Fetches an individual document's metadata record (targeted `/api/documents/4/` in the test script).
5. **Scenario 5 — Document Version Download (`GET /api/documents/{id}/versions/{version_id}/download/`):** Streams a stored document version (`/api/documents/4/versions/1/download/`) to exercise version lookup and file-download handling.
6. **Scenario 6 — Analytics Summary (`GET /api/analytics/summary/`):** Retrieves the active document summary count to exercise database aggregation queries.

```bash
# Run Locust against the local development server
# Requires LOCUST_USERNAME and LOCUST_PASSWORD in .env
locust -f locustfile.py --host=http://127.0.0.1:8000
```

### 6. Test Results

| Metric | Test 1 | Test 2 | Test 3 |
| :--- | ---: | ---: | ---: |
| **Concurrent users** | 10 | 25 | 50 |
| **Total requests** | 1,080 | 1,352 | 2,106 |
| **Average response time** | 70.38 ms | 84.15 ms | 93.83 ms |
| **Failed requests** | 0 | 0 | 0 |

#### Test 1 — 10 Concurrent Users
- **Simulated users:** 10
- **Total requests:** 1,080
- **Average response time:** 70.38 ms
- **Failed requests:** 0
- **Observation:** Processed 1,080 requests with zero recorded failures and an average response time of 70.38 ms.

#### Test 2 — 25 Concurrent Users
- **Simulated users:** 25
- **Total requests:** 1,352
- **Average response time:** 84.15 ms
- **Failed requests:** 0
- **Observation:** Processed 1,352 requests with zero recorded failures; average response time increased to 84.15 ms as concurrency grew to 25 users.

#### Test 3 — 50 Concurrent Users
- **Simulated users:** 50
- **Total requests:** 2,106
- **Average response time:** 93.83 ms
- **Failed requests:** 0
- **Observation:** At the maximum tested concurrency of 50 simulated users, the API processed 2,106 requests with zero recorded failures and an average response time of 93.83 ms.

### 7. Performance Comparison Charts

#### Average Response Time (ms)

```mermaid
xychart-beta
    title "Average Response Time by Concurrent Users (ms)"
    x-axis ["10 Users", "25 Users", "50 Users"]
    y-axis "Response Time (ms)" 0 --> 120
    bar [70.38, 84.15, 93.83]
    line [70.38, 84.15, 93.83]
```

#### Total Requests Processed

```mermaid
xychart-beta
    title "Total Requests Processed by Concurrent Users"
    x-axis ["10 Users", "25 Users", "50 Users"]
    y-axis "Total Requests" 0 --> 2400
    bar [1080, 1352, 2106]
```

### 8. Performance Analysis

1. The application processed requests across all three tested concurrency levels (`10`, `25`, and `50` simulated users).
2. Average response time increased gradually from **70.38 ms** (10 users) to **84.15 ms** (25 users) and **93.83 ms** (50 users).
3. **Zero failed requests** were recorded in any of the three test runs.
4. The highest tested workload was **50 concurrent simulated users**, handling **2,106 total requests**.
5. These results provide an initial baseline for API responsiveness and reliability under local development conditions.

### 9. Key Findings

- **Maximum tested concurrency:** 50 concurrent simulated users
- **Total requests (50-user test):** 2,106 requests
- **Average response time (50-user test):** 93.83 ms
- **Failed requests across all 3 runs:** 0
- **Sub-100 ms average latency:** Average response time remained below `100 ms` across all three recorded local tests.

### 10. Testing Limitations

- Tests were executed against the **local Django development server**, not a production deployment (Gunicorn/WSGI, cloud networking, or reverse proxy).
- Only up to **50 concurrent simulated users** were tested.
- Production results will differ based on server hardware, network latency, worker count, and PostgreSQL configuration.
- The recorded test summaries do **not** include P95/P99 tail latency, exact test duration, Locust spawn rate, CPU/memory utilization, or database query execution statistics (e.g., `EXPLAIN ANALYZE`).

---

## Local Setup

### 1. Clone the repository
```bash
git clone https://github.com/adityachillarge005/DocuVault.git
cd DocuVault
```

### 2. Create and activate a virtual environment
```bash
python -m venv .venv
# Windows
.venv\Scripts\activate
# macOS / Linux
source .venv/bin/activate
```

### 3. Install dependencies
```bash
pip install -r requirements.txt
```

### 4. Configure environment variables
Create a `.env` file in the project root:
```env
SECRET_KEY=your-django-secret-key
DB_NAME=docuvault
DB_USER=postgres
DB_PASSWORD=your-postgres-password
DB_HOST=localhost
DB_PORT=5432
```

### 5. Run database migrations & start the server
```bash
python manage.py migrate
python manage.py createsuperuser   # Optional: create an admin user
python manage.py runserver
```

Open `http://127.0.0.1:8000/` in your browser.

---

## License

See [LICENSE](LICENSE) for details.
