/**
 * DocuVault Dashboard Controller
 */
(function () {
  "use strict";

  async function initDashboard() {
    const user = await window.Auth.requireAuth();
    if (!user) return;

    const greetingEl = document.getElementById("dashboard-greeting");
    if (greetingEl) {
      greetingEl.textContent = `Welcome back, ${user.username}`;
    }

    const recentBody = document.getElementById("recent-docs-tbody");
    recentBody.innerHTML = window.UI.renderTableSkeleton(4, 5);

    const alertBox = document.getElementById("dashboard-alert");

    try {
      const [
        summaryRes,
        categoryStatsRes,
        mostViewedRes,
        mostDownloadedRes,
        monthlyRes,
        categoriesData,
        tagsRes,
        recentDocsRes,
      ] = await Promise.allSettled([
        window.API.analytics.summary(),
        window.API.analytics.byCategory(),
        window.API.analytics.mostViewed(),
        window.API.analytics.mostDownloaded(),
        window.API.analytics.monthlyTrends(),
        window.UI.loadCategoriesMap(),
        window.API.tags.list(),
        window.API.documents.list({ page_size: 5, ordering: "-created_at" }),
      ]);

      // KPI: Total Documents (exact backend key: "total_documents are")
      const totalDocs =
        summaryRes.status === "fulfilled" && summaryRes.value
          ? summaryRes.value["total_documents are"] ?? 0
          : 0;
      document.getElementById("stat-total-docs").textContent = String(totalDocs);

      // KPI: Categories & Tags
      const categoriesMap =
        categoriesData.status === "fulfilled" ? categoriesData.value.map : new Map();
      const catCount =
        categoriesData.status === "fulfilled" ? categoriesData.value.list.length : 0;
      const tagCount =
        tagsRes.status === "fulfilled" && Array.isArray(tagsRes.value) ? tagsRes.value.length : 0;
      document.getElementById("stat-total-categories").textContent = String(catCount);
      document.getElementById("stat-tags-meta").textContent = `${tagCount} tag${tagCount === 1 ? "" : "s"} configured`;

      // KPI: Total Views
      const viewedRows =
        mostViewedRes.status === "fulfilled" && mostViewedRes.value
          ? mostViewedRes.value.document_view_based_count || []
          : [];
      const totalViews = viewedRows.reduce((acc, r) => acc + (Number(r.view_count) || 0), 0);
      document.getElementById("stat-total-views").textContent = totalViews.toLocaleString();

      // KPI: Total Downloads
      const downloadedRows =
        mostDownloadedRes.status === "fulfilled" && mostDownloadedRes.value
          ? mostDownloadedRes.value.document_download_based_count || []
          : [];
      const totalDownloads = downloadedRows.reduce(
        (acc, r) => acc + (Number(r.download_count) || 0),
        0
      );
      document.getElementById("stat-total-downloads").textContent =
        totalDownloads.toLocaleString();

      // Chart: Monthly Trends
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
        { emptyMessage: "Upload documents to see monthly trends." }
      );

      // Chart: Category Distribution Donut
      const catStatsRows =
        categoryStatsRes.status === "fulfilled" && categoryStatsRes.value
          ? categoryStatsRes.value.category_based_count || []
          : [];
      window.Charts.renderDonutChart(
        document.getElementById("chart-category-dist"),
        catStatsRows.map((r) => ({
          label: r.category__name || "Uncategorized",
          value: r.doc_count,
        })),
        { centerLabel: "Docs", emptyMessage: "No categorized documents yet." }
      );

      // Recent Documents Table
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
                description: "Upload your first PDF, DOCX, or TXT document to get started.",
                actionHtml: '<a href="/documents/upload/" class="btn btn-primary btn-sm">Upload Document</a>',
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
                  <a href="/documents/${doc.id}/" class="table-title-cell" style="color:var(--text-primary);">
                    <span class="table-doc-icon">${window.UI.ICONS.fileText}</span>
                    <span style="min-width:0;">
                      <span class="font-medium truncate" style="display:block;max-width:280px;">${window.UI.escapeHtml(doc.title)}</span>
                      <span class="text-xs text-muted truncate" style="display:block;max-width:280px;">${window.UI.escapeHtml(doc.description || "No description")}</span>
                    </span>
                  </a>
                </td>
                <td><span class="badge badge-neutral">${window.UI.escapeHtml(catName)}</span></td>
                <td class="text-xs text-muted" style="white-space:nowrap;">${window.UI.formatRelativeTime(doc.created_at)}</td>
                <td class="text-right">
                  <a href="/documents/${doc.id}/" class="btn btn-ghost btn-sm">Open</a>
                </td>
              </tr>
            `;
          })
          .join("");
      }

      // Right Side Panel: For Admin show recent audit logs; for Employees show Top Viewed docs
      const sideList = document.getElementById("side-activity-list");
      const sideTitle = document.getElementById("side-activity-title");
      const sideSubtitle = document.getElementById("side-activity-subtitle");

      if (window.Auth.isAdmin(user)) {
        try {
          const logs = await window.API.accessLogs.list();
          sideTitle.textContent = "Recent Access Activity";
          sideSubtitle.textContent = "Latest views and downloads";
          const recentLogs = (Array.isArray(logs) ? logs : []).slice(0, 6);
          if (recentLogs.length === 0) {
            sideList.innerHTML = window.UI.renderEmptyState({
              icon: "shield",
              title: "No activity yet",
              description: "Document view and download events will appear here.",
            });
          } else {
            sideList.innerHTML = recentLogs
              .map((log) => {
                const isDownload = log.action === "DOWNLOAD";
                return `
                  <div class="activity-item">
                    <span class="activity-dot ${isDownload ? "is-download" : ""}"></span>
                    <div style="min-width:0;flex:1;">
                      <div class="text-sm" style="color:var(--text-primary);">
                        <span class="font-medium">${isDownload ? "Downloaded" : "Viewed"}</span>
                        <a href="/documents/${log.document}/" class="font-medium">Document #${log.document}</a>
                      </div>
                      <div class="text-xs text-muted mt-1">
                        User #${log.user} &middot; ${window.UI.formatRelativeTime(log.accessed_at)}
                      </div>
                    </div>
                  </div>
                `;
              })
              .join("");
          }
        } catch {
          renderTopViewedFallback(sideList, viewedRows);
        }
      } else {
        renderTopViewedFallback(sideList, viewedRows);
      }
    } catch (err) {
      if (alertBox) {
        alertBox.innerHTML = window.UI.renderInlineAlert(
          err.message || "Unable to load dashboard data."
        );
      }
    }
  }

  function renderTopViewedFallback(container, viewedRows) {
    if (!viewedRows || viewedRows.length === 0) {
      container.innerHTML = window.UI.renderEmptyState({
        icon: "eye",
        title: "No views recorded",
        description: "Open documents to start tracking access insights.",
      });
      return;
    }
    container.innerHTML = viewedRows
      .slice(0, 6)
      .map(
        (item) => `
          <div class="activity-item">
            <span class="activity-dot"></span>
            <div style="min-width:0;flex:1;">
              <a href="/documents/${item.document_id}/" class="font-medium text-sm truncate" style="display:block;color:var(--text-primary);">
                ${window.UI.escapeHtml(item.document__title || `Document #${item.document_id}`)}
              </a>
              <div class="text-xs text-muted mt-1">${Number(item.view_count).toLocaleString()} views</div>
            </div>
          </div>
        `
      )
      .join("");
  }

  document.addEventListener("DOMContentLoaded", initDashboard);
})();
