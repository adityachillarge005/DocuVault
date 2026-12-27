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
