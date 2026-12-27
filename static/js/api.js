/**
 * DocuVault API Client
 * Centralized HTTP communication layer mapped strictly to actual DRF endpoints.
 * Handles JWT access/refresh tokens, silent single-flight refresh, error normalization,
 * FormData uploads, and authenticated binary downloads.
 */
(function (global) {
  "use strict";

  const STORAGE_KEYS = {
    access: "docuvault_access_token",
    refresh: "docuvault_refresh_token",
    user: "docuvault_user",
  };

  let refreshPromise = null;

  /* ------------------------------------------------------------------------
   * Token Storage & JWT Helpers
   * ------------------------------------------------------------------------ */
  const TokenStore = {
    getAccess() {
      return localStorage.getItem(STORAGE_KEYS.access);
    },
    getRefresh() {
      return localStorage.getItem(STORAGE_KEYS.refresh);
    },
    setTokens(access, refresh) {
      if (access) localStorage.setItem(STORAGE_KEYS.access, access);
      if (refresh) localStorage.setItem(STORAGE_KEYS.refresh, refresh);
    },
    getCachedUser() {
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.user);
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    },
    setCachedUser(user) {
      if (user) {
        localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
      } else {
        localStorage.removeItem(STORAGE_KEYS.user);
      }
    },
    clear() {
      localStorage.removeItem(STORAGE_KEYS.access);
      localStorage.removeItem(STORAGE_KEYS.refresh);
      localStorage.removeItem(STORAGE_KEYS.user);
    },
    isExpiringSoon(token, bufferSeconds = 30) {
      if (!token) return true;
      try {
        const parts = token.split(".");
        if (parts.length !== 3) return true;
        const payload = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
        if (!payload.exp) return false;
        const nowSeconds = Math.floor(Date.now() / 1000);
        return payload.exp - nowSeconds <= bufferSeconds;
      } catch {
        return true;
      }
    },
  };

  /* ------------------------------------------------------------------------
   * API Error Normalization
   * ------------------------------------------------------------------------ */
  class ApiError extends Error {
    constructor(message, status, data) {
      super(message);
      this.name = "ApiError";
      this.status = status;
      this.data = data;
      this.fieldErrors = extractFieldErrors(data);
    }
  }

  function extractFieldErrors(data) {
    if (!data || typeof data !== "object" || Array.isArray(data)) return {};
    const fields = {};
    for (const [key, value] of Object.entries(data)) {
      if (["detail", "error", "message", "non_field_errors"].includes(key)) continue;
      if (Array.isArray(value)) {
        fields[key] = value.map(String).join(" ");
      } else if (typeof value === "string") {
        fields[key] = value;
      }
    }
    return fields;
  }

  function extractErrorMessage(data, fallback) {
    if (!data) return fallback;
    if (typeof data === "string") return data;
    if (Array.isArray(data)) return data.map(String).join(" ");
    if (data.detail) return String(data.detail);
    if (data.error) return String(data.error);
    if (data.message) return String(data.message);
    if (data.non_field_errors) {
      return Array.isArray(data.non_field_errors)
        ? data.non_field_errors.join(" ")
        : String(data.non_field_errors);
    }
    const keys = Object.keys(data);
    if (keys.length > 0) {
      const first = data[keys[0]];
      const msg = Array.isArray(first) ? first.join(" ") : String(first);
      return `${keys[0].replace(/_/g, " ")}: ${msg}`;
    }
    return fallback;
  }

  /* ------------------------------------------------------------------------
   * Silent Token Refresh (Single-Flight Queue)
   * ------------------------------------------------------------------------ */
  async function refreshAccessToken() {
    if (refreshPromise) return refreshPromise;

    const refresh = TokenStore.getRefresh();
    if (!refresh) {
      throw new ApiError("Session expired. Please sign in again.", 401, null);
    }

    refreshPromise = (async () => {
      try {
        const res = await fetch("/api/auth/token/refresh/", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refresh }),
        });

        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.access) {
          TokenStore.clear();
          throw new ApiError("Session expired. Please sign in again.", 401, data);
        }

        TokenStore.setTokens(data.access, data.refresh || refresh);
        return data.access;
      } finally {
        refreshPromise = null;
      }
    })();

    return refreshPromise;
  }

  function redirectToLogin() {
    const path = window.location.pathname;
    if (path === "/login/" || path === "/register/") return;
    const next = encodeURIComponent(window.location.pathname + window.location.search);
    window.location.href = `/login/?next=${next}`;
  }

  /* ------------------------------------------------------------------------
   * Core Request Helper
   * ------------------------------------------------------------------------ */
  async function request(url, options = {}) {
    const {
      method = "GET",
      body = undefined,
      auth = true,
      isFormData = false,
      responseType = "json",
      retryOn401 = true,
    } = options;

    let accessToken = TokenStore.getAccess();
    if (auth && accessToken && TokenStore.isExpiringSoon(accessToken) && TokenStore.getRefresh()) {
      try {
        accessToken = await refreshAccessToken();
      } catch (err) {
        if (retryOn401) {
          TokenStore.clear();
          redirectToLogin();
        }
        throw err;
      }
    }

    const headers = {};
    if (!isFormData && body !== undefined) {
      headers["Content-Type"] = "application/json";
    }
    if (auth && accessToken) {
      headers["Authorization"] = `Bearer ${accessToken}`;
    }

    const fetchOptions = { method, headers };
    if (body !== undefined) {
      fetchOptions.body = isFormData ? body : JSON.stringify(body);
    }

    let response;
    try {
      response = await fetch(url, fetchOptions);
    } catch {
      throw new ApiError("Network error. Please check your connection and try again.", 0, null);
    }

    // Attempt silent refresh once on 401 for authenticated endpoints
    if (response.status === 401 && auth && retryOn401 && TokenStore.getRefresh()) {
      try {
        const newAccess = await refreshAccessToken();
        headers["Authorization"] = `Bearer ${newAccess}`;
        response = await fetch(url, { method, headers, body: fetchOptions.body });
      } catch (refreshErr) {
        TokenStore.clear();
        redirectToLogin();
        throw refreshErr;
      }
    }

    if (response.status === 204) {
      return null;
    }

    if (!response.ok) {
      let errData = null;
      const contentType = response.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        errData = await response.json().catch(() => null);
      } else {
        errData = await response.text().catch(() => null);
      }
      const fallback = `Request failed (${response.status})`;
      throw new ApiError(extractErrorMessage(errData, fallback), response.status, errData);
    }

    if (responseType === "blob") {
      return {
        blob: await response.blob(),
        headers: response.headers,
      };
    }

    if (responseType === "text") {
      return await response.text();
    }

    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      return await response.json();
    }
    return null;
  }

  function buildQueryString(params = {}) {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && String(val).trim() !== "") {
        qs.set(key, String(val).trim());
      }
    });
    const str = qs.toString();
    return str ? `?${str}` : "";
  }

  function parseDownloadFilename(contentDisposition, fallback) {
    if (!contentDisposition) return fallback;
    const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
    if (utf8Match && utf8Match[1]) {
      return decodeURIComponent(utf8Match[1].trim());
    }
    const match = contentDisposition.match(/filename="?([^";]+)"?/i);
    if (match && match[1]) {
      return match[1].trim();
    }
    return fallback;
  }

  /* ------------------------------------------------------------------------
   * Endpoint Wrappers (100% matched to Django URLconf & Serializers)
   * ------------------------------------------------------------------------ */
  const API = {
    TokenStore,
    ApiError,

    auth: {
      login(username, password) {
        return request("/api/auth/login/", {
          method: "POST",
          auth: false,
          retryOn401: false,
          body: { username, password },
        });
      },
      register(payload) {
        // { username, email, password, confirm_password }
        return request("/api/auth/register/", {
          method: "POST",
          auth: false,
          retryOn401: false,
          body: payload,
        });
      },
      refresh(refresh) {
        return request("/api/auth/token/refresh/", {
          method: "POST",
          auth: false,
          retryOn401: false,
          body: { refresh },
        });
      },
      me() {
        return request("/api/auth/me/");
      },
      logout(refresh) {
        return request("/api/auth/logout/", {
          method: "POST",
          retryOn401: false,
          body: { refresh },
        });
      },
    },

    documents: {
      list(params = {}) {
        // params: search, fulltext, category, file_type (PDF|DOCX|TEXT), ordering, page, page_size
        return request(`/api/documents/${buildQueryString(params)}`);
      },
      get(id) {
        // NOTE: Backend logs a VIEW access event on this call.
        return request(`/api/documents/${id}/`);
      },
      upload(formData) {
        // FormData fields: title, description, category, file_path
        return request("/api/documents/upload/", {
          method: "POST",
          body: formData,
          isFormData: true,
        });
      },
      softDelete(id) {
        return request(`/api/documents/delete/${id}/`, {
          method: "DELETE",
        });
      },
      getVersions(id) {
        return request(`/api/documents/${id}/versions/`);
      },
      uploadVersion(id, formData) {
        // FormData field: file_path
        return request(`/api/documents/${id}/versions/`, {
          method: "POST",
          body: formData,
          isFormData: true,
        });
      },
      async downloadVersion(id, versionNumber, fallbackFilename = "document") {
        // NOTE: Backend expects version_number (not version ID) and logs DOWNLOAD event.
        const { blob, headers } = await request(
          `/api/documents/${id}/versions/${versionNumber}/download/`,
          { responseType: "blob" }
        );
        const filename = parseDownloadFilename(
          headers.get("Content-Disposition"),
          fallbackFilename
        );
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = objectUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
        return filename;
      },
      getTags(id) {
        return request(`/api/documents/${id}/tags/`);
      },
      assignTags(id, tagIds) {
        return request(`/api/documents/${id}/tags/`, {
          method: "POST",
          body: { tags: tagIds },
        });
      },
      removeTag(id, tagId) {
        return request(`/api/documents/${id}/tags/${tagId}/`, {
          method: "DELETE",
        });
      },
    },

    categories: {
      list() {
        return request("/api/categories/");
      },
      get(id) {
        return request(`/api/categories/${id}/`);
      },
      create(payload) {
        // Admin only: { name, description }
        return request("/api/categories/", { method: "POST", body: payload });
      },
      update(id, payload) {
        // Admin only
        return request(`/api/categories/${id}/`, { method: "PATCH", body: payload });
      },
      remove(id) {
        // Admin only
        return request(`/api/categories/${id}/`, { method: "DELETE" });
      },
    },

    tags: {
      list() {
        return request("/api/tags/");
      },
      get(id) {
        return request(`/api/tags/${id}/`);
      },
      create(payload) {
        // Admin only: { name }
        return request("/api/tags/", { method: "POST", body: payload });
      },
      update(id, payload) {
        // Admin only: { name }
        return request(`/api/tags/${id}/`, { method: "PATCH", body: payload });
      },
      remove(id) {
        // Admin only
        return request(`/api/tags/${id}/`, { method: "DELETE" });
      },
    },

    analytics: {
      summary() {
        // Returns { "total_documents are": <number> }
        return request("/api/analytics/summary/");
      },
      byCategory() {
        // Returns { category_based_count: [{ category__name, doc_count }] }
        return request("/api/analytics/category_based/");
      },
      activeUsers() {
        // Returns { user_active_based_count: [{ uploaded_by__username, active_count }] }
        return request("/api/analytics/user_active/");
      },
      mostViewed() {
        // Returns { document_view_based_count: [{ document_id, document__title, view_count }] }
        return request("/api/analytics/most_viewed/");
      },
      mostDownloaded() {
        // Returns { document_download_based_count: [{ document_id, document__title, download_count }] }
        return request("/api/analytics/most_downloaded/");
      },
      monthlyTrends() {
        // Returns { monthly_trends_documents: [{ month, total }] }
        return request("/api/analytics/monthly_trends/");
      },
    },

    accessLogs: {
      list() {
        // Admin only: returns array of DocumentAccessLog objects
        return request("/api/accesslog/");
      },
    },
  };

  global.API = API;
})(window);
