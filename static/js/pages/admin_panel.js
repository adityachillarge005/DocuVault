/**
 * DocuVault Admin Panel Controller
 * Shows access audit logs from GET /api/accesslog/ (IsAdmin backend-protected)
 * with fast client-side filtering, search, and pagination.
 */
(function () {
  "use strict";

  const PAGE_SIZE = 20;

  const state = {
    allLogs: [],
    filteredLogs: [],
    docTitleMap: new Map(),
    page: 1,
    search: "",
    action: "",
    status: "",
  };

  function applyFilters() {
    const q = state.search.toLowerCase();
    state.filteredLogs = state.allLogs.filter((log) => {
      if (state.action && log.action !== state.action) return false;
      if (state.status === "200" && Number(log.status) !== 200) return false;
      if (state.status === "error" && Number(log.status) === 200) return false;
      if (q) {
        const docTitle = (state.docTitleMap.get(Number(log.document)) || "").toLowerCase();
        const hay = `${log.document} ${docTitle} ${log.user} ${log.ip_address || ""} ${log.user_agent || ""} ${log.action}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    state.page = 1;
    renderTable();
  }

  function renderTable() {
    const tbody = document.getElementById("adm-logs-tbody");
    const info = document.getElementById("adm-pagination-info");
    const indicator = document.getElementById("adm-page-indicator");
    const prevBtn = document.getElementById("adm-prev-btn");
    const nextBtn = document.getElementById("adm-next-btn");

    const total = state.filteredLogs.length;
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const startIdx = (state.page - 1) * PAGE_SIZE;
    const slice = state.filteredLogs.slice(startIdx, startIdx + PAGE_SIZE);

    if (total === 0) {
      info.textContent = "Showing 0 log entries";
      tbody.innerHTML = `
        <tr>
          <td colspan="7">
            ${window.UI.renderEmptyState({
              icon: "shield",
              title: "No matching audit logs",
              description: "Try clearing your search or action filter.",
            })}
          </td>
        </tr>
      `;
    } else {
      info.textContent = `Showing ${startIdx + 1}–${startIdx + slice.length} of ${total.toLocaleString()} events`;
      tbody.innerHTML = slice
        .map((log) => {
          const isDownload = log.action === "DOWNLOAD";
          const docTitle = state.docTitleMap.get(Number(log.document));
          const detailsText =
            log.details && Object.keys(log.details).length > 0
              ? JSON.stringify(log.details)
              : "—";
          return `
            <tr>
              <td class="text-xs text-muted" style="white-space:nowrap;">${window.UI.formatDate(log.accessed_at, true)}</td>
              <td>
                <span class="badge ${isDownload ? "badge-success" : "badge-brand"}">${window.UI.escapeHtml(log.action)}</span>
              </td>
              <td>
                <a href="/documents/${log.document}/" class="font-medium truncate" style="display:block;max-width:220px;color:var(--text-primary);">
                  ${window.UI.escapeHtml(docTitle || `Document #${log.document}`)}
                </a>
              </td>
              <td class="text-xs text-mono">User #${window.UI.escapeHtml(log.user)}</td>
              <td>
                <span class="badge ${Number(log.status) === 200 ? "badge-neutral" : "badge-danger"}">${window.UI.escapeHtml(log.status)}</span>
              </td>
              <td class="text-xs text-mono text-muted">${window.UI.escapeHtml(log.ip_address || "—")}</td>
              <td class="text-xs text-mono text-muted">
                <span class="truncate" style="display:block;max-width:160px;" title="${window.UI.escapeHtml(detailsText)}">${window.UI.escapeHtml(detailsText)}</span>
              </td>
            </tr>
          `;
        })
        .join("");
    }

    indicator.textContent = `Page ${state.page} of ${totalPages}`;
    prevBtn.disabled = state.page <= 1;
    nextBtn.disabled = state.page >= totalPages;
  }

  async function loadAdminData() {
    const alertBox = document.getElementById("admin-alert");
    const tbody = document.getElementById("adm-logs-tbody");
    const refreshBtn = document.getElementById("adm-refresh-logs");
    alertBox.innerHTML = "";
    tbody.innerHTML = window.UI.renderTableSkeleton(7, 8);
    window.UI.setButtonLoading(refreshBtn, true, "Loading...");

    try {
      const [logsRes, docsRes, catsRes, tagsRes] = await Promise.allSettled([
        window.API.accessLogs.list(),
        window.API.documents.list({ page_size: 100 }),
        window.API.categories.list(),
        window.API.tags.list(),
      ]);

      if (logsRes.status === "rejected") {
        throw logsRes.reason;
      }

      state.allLogs = Array.isArray(logsRes.value) ? logsRes.value : [];
      state.docTitleMap = new Map();
      if (docsRes.status === "fulfilled" && docsRes.value?.results) {
        docsRes.value.results.forEach((d) => state.docTitleMap.set(Number(d.id), d.title));
      }

      const viewCount = state.allLogs.filter((l) => l.action === "VIEW").length;
      const downloadCount = state.allLogs.filter((l) => l.action === "DOWNLOAD").length;
      const catCount = catsRes.status === "fulfilled" && Array.isArray(catsRes.value) ? catsRes.value.length : 0;
      const tagCount = tagsRes.status === "fulfilled" && Array.isArray(tagsRes.value) ? tagsRes.value.length : 0;

      document.getElementById("adm-total-logs").textContent = state.allLogs.length.toLocaleString();
      document.getElementById("adm-view-logs").textContent = viewCount.toLocaleString();
      document.getElementById("adm-download-logs").textContent = downloadCount.toLocaleString();
      document.getElementById("adm-taxonomy-count").textContent = String(catCount + tagCount);
      document.getElementById("adm-taxonomy-meta").textContent = `${catCount} categories · ${tagCount} tags`;

      applyFilters();
    } catch (err) {
      tbody.innerHTML = "";
      if (err?.status === 403) {
        document.getElementById("admin-workspace").classList.add("hidden");
        document.getElementById("admin-restricted").classList.remove("hidden");
      } else {
        alertBox.innerHTML = window.UI.renderInlineAlert(
          err?.message || "Failed to load audit logs."
        );
      }
    } finally {
      window.UI.setButtonLoading(refreshBtn, false);
    }
  }

  function bindEvents() {
    document.getElementById("adm-log-search").addEventListener(
      "input",
      window.UI.debounce((e) => {
        state.search = e.target.value.trim();
        applyFilters();
      }, 180)
    );

    document.getElementById("adm-action-filter").addEventListener("change", (e) => {
      state.action = e.target.value;
      applyFilters();
    });

    document.getElementById("adm-status-filter").addEventListener("change", (e) => {
      state.status = e.target.value;
      applyFilters();
    });

    document.getElementById("adm-refresh-logs").addEventListener("click", loadAdminData);

    document.getElementById("adm-prev-btn").addEventListener("click", () => {
      if (state.page > 1) {
        state.page -= 1;
        renderTable();
      }
    });

    document.getElementById("adm-next-btn").addEventListener("click", () => {
      const totalPages = Math.max(1, Math.ceil(state.filteredLogs.length / PAGE_SIZE));
      if (state.page < totalPages) {
        state.page += 1;
        renderTable();
      }
    });
  }

  async function init() {
    const user = await window.Auth.requireAuth();
    if (!user) return;

    if (!window.Auth.isAdmin(user)) {
      document.getElementById("admin-restricted").classList.remove("hidden");
      return;
    }

    document.getElementById("admin-workspace").classList.remove("hidden");
    bindEvents();
    await loadAdminData();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
