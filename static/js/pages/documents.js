/**
 * DocuVault Documents Browser Controller
 * Connects to GET /api/documents/ with search, PostgreSQL fulltext search,
 * category & file_type filtering, ordering, pagination, and soft delete.
 */
(function () {
  "use strict";

  const state = {
    user: null,
    categoriesMap: new Map(),
    searchMode: "search", // "search" | "fulltext"
    query: "",
    category: "",
    fileType: "",
    ordering: "-created_at",
    page: 1,
    pageSize: 10,
    totalCount: 0,
    hasNext: false,
    hasPrev: false,
  };

  function readUrlParams() {
    const params = new URLSearchParams(window.location.search);
    if (params.get("fulltext")) {
      state.searchMode = "fulltext";
      state.query = params.get("fulltext");
    } else if (params.get("search")) {
      state.searchMode = "search";
      state.query = params.get("search");
    }
    if (params.get("category")) state.category = params.get("category");
    if (params.get("file_type")) state.fileType = params.get("file_type");
    if (params.get("ordering")) state.ordering = params.get("ordering");
    if (params.get("page")) state.page = Math.max(1, Number(params.get("page")) || 1);
    if (params.get("page_size")) state.pageSize = Number(params.get("page_size")) || 10;
  }

  function syncUrlParams() {
    const qs = new URLSearchParams();
    if (state.query) {
      qs.set(state.searchMode, state.query);
    }
    if (state.category) qs.set("category", state.category);
    if (state.fileType) qs.set("file_type", state.fileType);
    if (state.ordering && state.ordering !== "-created_at") qs.set("ordering", state.ordering);
    if (state.page > 1) qs.set("page", String(state.page));
    if (state.pageSize !== 10) qs.set("page_size", String(state.pageSize));
    const str = qs.toString();
    const newUrl = str ? `/documents/?${str}` : "/documents/";
    window.history.replaceState({}, "", newUrl);
  }

  function syncFormControls() {
    const searchInput = document.getElementById("docs-search-input");
    const catSelect = document.getElementById("docs-category-filter");
    const typeSelect = document.getElementById("docs-type-filter");
    const ordSelect = document.getElementById("docs-ordering");
    const sizeSelect = document.getElementById("docs-page-size");

    if (searchInput) {
      searchInput.value = state.query;
      searchInput.placeholder =
        state.searchMode === "fulltext"
          ? "Search inside document contents (PostgreSQL full-text)..."
          : "Search by title or description...";
    }
    document.querySelectorAll("[data-search-mode]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.searchMode === state.searchMode);
    });
    if (catSelect) catSelect.value = state.category;
    if (typeSelect) typeSelect.value = state.fileType;
    if (ordSelect) {
      ordSelect.value = state.ordering;
      ordSelect.disabled = state.searchMode === "fulltext" && Boolean(state.query);
    }
    if (sizeSelect) sizeSelect.value = String(state.pageSize);

    const banner = document.getElementById("fulltext-banner");
    if (banner) {
      banner.classList.toggle("hidden", !(state.searchMode === "fulltext" && state.query));
    }
  }

  async function populateCategoryFilter() {
    const catSelect = document.getElementById("docs-category-filter");
    try {
      const { list, map } = await window.UI.loadCategoriesMap();
      state.categoriesMap = map;
      catSelect.innerHTML =
        '<option value="">All categories</option>' +
        list
          .map(
            (c) =>
              `<option value="${c.id}">${window.UI.escapeHtml(c.name)}</option>`
          )
          .join("");
      catSelect.value = state.category;
    } catch {
      // Leave default option
    }
  }

  async function loadDocuments() {
    const tbody = document.getElementById("documents-tbody");
    const alertBox = document.getElementById("documents-alert");
    if (alertBox) alertBox.innerHTML = "";

    tbody.innerHTML = window.UI.renderTableSkeleton(6, 6);
    syncFormControls();
    syncUrlParams();

    const params = {
      page: state.page,
      page_size: state.pageSize,
    };
    if (state.query) {
      params[state.searchMode] = state.query;
    }
    if (state.category) params.category = state.category;
    if (state.fileType) params.file_type = state.fileType;
    if (state.ordering) params.ordering = state.ordering;

    try {
      const data = await window.API.documents.list(params);
      const results = data.results || [];
      state.totalCount = Number(data.count) || 0;
      state.hasNext = Boolean(data.next);
      state.hasPrev = Boolean(data.previous);

      renderTable(results);
      renderPagination(results.length);
    } catch (err) {
      tbody.innerHTML = "";
      if (alertBox) {
        alertBox.innerHTML = window.UI.renderInlineAlert(
          err.message || "Failed to load documents."
        );
      }
      renderPagination(0);
    }
  }

  function renderTable(docs) {
    const tbody = document.getElementById("documents-tbody");
    if (docs.length === 0) {
      const hasFilters = Boolean(state.query || state.category || state.fileType);
      tbody.innerHTML = `
        <tr>
          <td colspan="6">
            ${window.UI.renderEmptyState({
              icon: hasFilters ? "search" : "file",
              title: hasFilters ? "No matching documents" : "Your library is empty",
              description: hasFilters
                ? "Try adjusting your search query, mode, or filters."
                : "Upload a PDF, DOCX, or TXT file to start organizing your documents.",
              actionHtml: hasFilters
                ? '<button type="button" class="btn btn-secondary btn-sm" id="empty-reset-btn">Clear filters</button>'
                : '<a href="/documents/upload/" class="btn btn-primary btn-sm">Upload Document</a>',
            })}
          </td>
        </tr>
      `;
      const reset = document.getElementById("empty-reset-btn");
      if (reset) reset.addEventListener("click", resetFilters);
      return;
    }

    tbody.innerHTML = docs
      .map((doc) => {
        const cat = state.categoriesMap.get(Number(doc.category));
        const catName = cat ? cat.name : `Category #${doc.category}`;
        const canManage = window.Auth.canManageDocument(state.user, doc);
        return `
          <tr>
            <td>
              <a href="/documents/${doc.id}/" class="font-medium truncate" style="display:block;max-width:340px;color:var(--text-primary);">
                ${window.UI.escapeHtml(doc.title)}
              </a>
              <span class="text-xs text-muted truncate" style="display:block;max-width:340px;margin-top:2px;">
                ${window.UI.escapeHtml(doc.description || "No description")}
              </span>
            </td>
            <td class="text-sm text-secondary" style="white-space:nowrap;">${window.UI.escapeHtml(catName)}</td>
            <td class="text-sm text-secondary" style="white-space:nowrap;">${window.UI.formatOwnerLabel(doc.uploaded_by, state.user)}</td>
            <td class="text-xs text-muted tabular-nums" style="white-space:nowrap;">${window.UI.formatDate(doc.created_at)}</td>
            <td class="text-xs text-muted tabular-nums" style="white-space:nowrap;">${window.UI.formatRelativeTime(doc.updated_at)}</td>
            <td class="text-right" style="white-space:nowrap;">
              <a href="/documents/${doc.id}/" class="text-sm font-medium" style="margin-right:${canManage ? "10px" : "0"};">Open</a>
              ${
                canManage
                  ? `<button type="button" class="btn btn-ghost btn-icon btn-sm text-danger" data-delete-doc="${doc.id}" data-doc-title="${window.UI.escapeHtml(doc.title)}" title="Delete document" aria-label="Delete document">${window.UI.ICONS.trash}</button>`
                  : ""
              }
            </td>
          </tr>
        `;
      })
      .join("");

    tbody.querySelectorAll("[data-delete-doc]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const docId = btn.dataset.deleteDoc;
        const docTitle = btn.dataset.docTitle || `Document #${docId}`;
        const confirmed = await window.UI.confirmDialog({
          title: "Delete document",
          message: `"${docTitle}" will be soft-deleted and hidden from the document library. Existing access logs and versions remain preserved in the database.`,
          confirmText: "Delete document",
          danger: true,
        });
        if (!confirmed) return;

        try {
          await window.API.documents.softDelete(docId);
          window.UI.toast(`"${docTitle}" deleted successfully.`, "success");
          loadDocuments();
        } catch (err) {
          window.UI.toast(err.message || "Unable to delete document.", "error");
        }
      });
    });
  }

  function renderPagination(currentCount) {
    const info = document.getElementById("pagination-info");
    const countMeta = document.getElementById("library-result-count");
    const indicator = document.getElementById("page-indicator");
    const prevBtn = document.getElementById("page-prev-btn");
    const nextBtn = document.getElementById("page-next-btn");

    const totalPages = Math.max(1, Math.ceil(state.totalCount / state.pageSize));
    if (countMeta) {
      countMeta.textContent = `${state.totalCount} result${state.totalCount === 1 ? "" : "s"}`;
    }
    if (state.totalCount === 0) {
      info.textContent = "Showing 0 documents";
    } else {
      const start = (state.page - 1) * state.pageSize + 1;
      const end = start + currentCount - 1;
      info.textContent = `Showing ${start}–${end} of ${state.totalCount} document${state.totalCount === 1 ? "" : "s"}`;
    }
    indicator.textContent = `Page ${state.page} of ${totalPages}`;
    prevBtn.disabled = !state.hasPrev;
    nextBtn.disabled = !state.hasNext;
  }

  function resetFilters() {
    state.searchMode = "search";
    state.query = "";
    state.category = "";
    state.fileType = "";
    state.ordering = "-created_at";
    state.page = 1;
    loadDocuments();
  }

  function bindEvents() {
    const form = document.getElementById("documents-filter-form");
    const searchInput = document.getElementById("docs-search-input");
    const catSelect = document.getElementById("docs-category-filter");
    const typeSelect = document.getElementById("docs-type-filter");
    const ordSelect = document.getElementById("docs-ordering");
    const sizeSelect = document.getElementById("docs-page-size");

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      state.query = searchInput.value.trim();
      state.category = catSelect.value;
      state.fileType = typeSelect.value;
      state.ordering = ordSelect.value;
      state.page = 1;
      loadDocuments();
    });

    document.querySelectorAll("[data-search-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.searchMode = btn.dataset.searchMode;
        syncFormControls();
        if (state.query) {
          state.page = 1;
          loadDocuments();
        }
      });
    });

    [catSelect, typeSelect, ordSelect].forEach((sel) => {
      sel.addEventListener("change", () => {
        state.query = searchInput.value.trim();
        state.category = catSelect.value;
        state.fileType = typeSelect.value;
        state.ordering = ordSelect.value;
        state.page = 1;
        loadDocuments();
      });
    });

    sizeSelect.addEventListener("change", () => {
      state.pageSize = Number(sizeSelect.value) || 10;
      state.page = 1;
      loadDocuments();
    });

    document.getElementById("docs-reset-btn").addEventListener("click", resetFilters);
    document.getElementById("page-prev-btn").addEventListener("click", () => {
      if (state.page > 1) {
        state.page -= 1;
        loadDocuments();
      }
    });
    document.getElementById("page-next-btn").addEventListener("click", () => {
      if (state.hasNext) {
        state.page += 1;
        loadDocuments();
      }
    });
  }

  async function init() {
    state.user = await window.Auth.requireAuth();
    if (!state.user) return;
    readUrlParams();
    await populateCategoryFilter();
    bindEvents();
    loadDocuments();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
