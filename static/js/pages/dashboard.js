/**
 * DocuVault Dashboard Controller
 * Displays only genuine backend-supported counts (Active Documents, Categories, Tags),
 * quick search (metadata & full-text), recent documents table, and real analytics.
 */
(function () {
  "use strict";

  let searchMode = "search";

  function initQuickSearch() {
    const form = document.getElementById("dash-search-form");
    const input = document.getElementById("dash-search-input");
    const modeButtons = document.querySelectorAll("[data-dash-mode]");
    if (!form || !input) return;

    modeButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        searchMode = btn.dataset.dashMode || "search";
        modeButtons.forEach((b) => b.classList.toggle("active", b === btn));
        input.placeholder =
          searchMode === "fulltext"
            ? "Search inside document contents (full-text)..."
            : "Search documents by title or description...";
        input.focus();
      });
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const q = input.value.trim();
      if (!q) {
        window.location.href = "/documents/";
        return;
      }
      window.location.href = `/documents/?${searchMode}=${encodeURIComponent(q)}`;
    });
  }

  async function initDashboard() {
    const user = await window.Auth.requireAuth();
    if (!user) return;

    initQuickSearch();

    const greetingEl = document.getElementById("dashboard-greeting");
    if (greetingEl) {
      greetingEl.textContent = "Dashboard";
    }

    const recentBody = document.getElementById("recent-docs-tbody");
    recentBody.innerHTML = window.UI.renderTableSkeleton(4, 6);

    const alertBox = document.getElementById("dashboard-alert");

    try {
      const [
        summaryRes,
        categoryStatsRes,
        monthlyRes,
        categoriesData,
        tagsRes,
        recentDocsRes,
      ] = await Promise.allSettled([
        window.API.analytics.summary(),
        window.API.analytics.byCategory(),
        window.API.analytics.monthlyTrends(),
        window.UI.loadCategoriesMap(),
        window.API.tags.list(),
        window.API.documents.list({ page_size: 8, ordering: "-created_at" }),
      ]);

      // Genuine backend count: Active Documents (exact key: "total_documents are")
      const totalDocs =
        summaryRes.status === "fulfilled" && summaryRes.value
          ? summaryRes.value["total_documents are"]
          : null;
      document.getElementById("stat-total-docs").textContent =
        totalDocs !== null && totalDocs !== undefined ? String(totalDocs) : "—";

      // Genuine backend count: Categories
      const categoriesMap =
        categoriesData.status === "fulfilled" ? categoriesData.value.map : new Map();
      const catCount =
        categoriesData.status === "fulfilled" ? categoriesData.value.list.length : null;
      document.getElementById("stat-total-categories").textContent =
        catCount !== null ? String(catCount) : "—";

      // Genuine backend count: Tags
      const tagCount =
        tagsRes.status === "fulfilled" && Array.isArray(tagsRes.value)
          ? tagsRes.value.length
          : null;
      document.getElementById("stat-total-tags").textContent =
        tagCount !== null ? String(tagCount) : "—";

      // Chart: Monthly Upload Trends
      const monthlyRows =
        monthlyRes.status === "fulfilled" && monthlyRes.value
          ? monthlyRes.value.monthly_trends_documents || []
          : [];
      window.Charts.renderLineChart(
        document.getElementById("chart-monthly-trends"),
        monthlyRows.map((r) => ({
          label: window.UI.formatMonthLabel(r.month),
          value: r.total,
        })),
        {
          width: 440,
          height: 200,
          emptyMessage: "No monthly upload data available yet.",
        }
      );

      // Chart: Category Distribution (compact horizontal bars — crisp and readable)
      const catStatsRows =
        categoryStatsRes.status === "fulfilled" && categoryStatsRes.value
          ? categoryStatsRes.value.category_based_count || []
          : [];
      window.Charts.renderHorizontalBars(
        document.getElementById("chart-category-dist"),
        catStatsRows.map((r) => ({
          label: r.category__name || "Uncategorized",
          value: r.doc_count,
        })),
        {
          unit: "docs",
          singleColor: "#2457C5",
          emptyMessage: "No categorized documents yet.",
        }
      );

      // Recent Documents Table (compact editorial rows)
      const docs =
        recentDocsRes.status === "fulfilled" && recentDocsRes.value
          ? recentDocsRes.value.results || []
          : [];
      if (docs.length === 0) {
        recentBody.innerHTML = `
          <tr>
            <td colspan="4">
              ${window.UI.renderEmptyState({
                icon: "file",
                title: "No documents yet",
                description: "Upload a PDF, DOCX, or TXT document to populate the library.",
                actionHtml:
                  '<a href="/documents/upload/" class="btn btn-primary btn-sm">Upload Document</a>',
              })}
            </td>
          </tr>
        `;
      } else {
        recentBody.innerHTML = docs
          .map((doc) => {
            const cat = categoriesMap.get(Number(doc.category));
            const catName = cat ? cat.name : `Category #${doc.category}`;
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
                <td class="text-sm text-secondary" style="white-space:nowrap;">
                  ${window.UI.escapeHtml(catName)}
                </td>
                <td class="text-xs text-muted tabular-nums" style="white-space:nowrap;">
                  ${window.UI.formatRelativeTime(doc.created_at)}
                </td>
                <td class="text-right" style="white-space:nowrap;">
                  <a href="/documents/${doc.id}/" class="text-sm font-medium">Open</a>
                </td>
              </tr>
            `;
          })
          .join("");
      }
    } catch (err) {
      if (alertBox) {
        alertBox.innerHTML = window.UI.renderInlineAlert(
          err.message || "Unable to load dashboard data."
        );
      }
    }
  }

  document.addEventListener("DOMContentLoaded", initDashboard);
})();
