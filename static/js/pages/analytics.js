/**
 * DocuVault Analytics Controller
 * Displays only genuine backend-supported analytics without synthesized totals
 * or redundant duplicate charts.
 */
(function () {
  "use strict";

  function renderLeaderboard(tbodyId, rows, countKey, unitLabel) {
    const tbody = document.getElementById(tbodyId);
    if (!rows || rows.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="3">
            <div class="empty-state" style="padding:2rem 1rem;">
              <p style="margin:0;">No ${unitLabel.toLowerCase()} recorded yet.</p>
            </div>
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = rows
      .slice(0, 10)
      .map(
        (row, idx) => `
          <tr>
            <td class="text-xs font-medium text-muted tabular-nums" style="width:44px;">${idx + 1}</td>
            <td>
              <a href="/documents/${row.document_id}/" class="font-medium truncate" style="display:block;max-width:340px;color:var(--text-primary);">
                ${window.UI.escapeHtml(row.document__title || `Document #${row.document_id}`)}
              </a>
            </td>
            <td class="text-right font-semibold tabular-nums" style="color:var(--text-primary);">
              ${Number(row[countKey] || 0).toLocaleString()}
            </td>
          </tr>
        `
      )
      .join("");
  }

  async function loadAnalytics() {
    const alertBox = document.getElementById("analytics-alert");
    const refreshBtn = document.getElementById("btn-refresh-analytics");
    alertBox.innerHTML = "";
    window.UI.setButtonLoading(refreshBtn, true, "Refreshing...");

    try {
      const [
        summaryRes,
        categoryRes,
        usersRes,
        viewedRes,
        downloadedRes,
        monthlyRes,
      ] = await Promise.all([
        window.API.analytics.summary(),
        window.API.analytics.byCategory(),
        window.API.analytics.activeUsers(),
        window.API.analytics.mostViewed(),
        window.API.analytics.mostDownloaded(),
        window.API.analytics.monthlyTrends(),
      ]);

      const totalDocs = summaryRes?.["total_documents are"] ?? 0;
      const catRows = categoryRes?.category_based_count || [];
      const userRows = usersRes?.user_active_based_count || [];
      const viewedRows = viewedRes?.document_view_based_count || [];
      const downloadedRows = downloadedRes?.document_download_based_count || [];
      const monthlyRows = monthlyRes?.monthly_trends_documents || [];

      document.getElementById("an-total-docs").textContent = Number(totalDocs).toLocaleString();
      document.getElementById("an-active-cats").textContent = String(catRows.length);

      window.Charts.renderLineChart(
        document.getElementById("an-chart-monthly"),
        monthlyRows.map((r) => ({
          label: window.UI.formatMonthLabel(r.month),
          value: r.total,
        })),
        { emptyMessage: "No monthly upload trend data yet." }
      );

      window.Charts.renderHorizontalBars(
        document.getElementById("an-chart-category"),
        catRows.map((r) => ({
          label: r.category__name || "Uncategorized",
          value: r.doc_count,
        })),
        {
          unit: "docs",
          singleColor: "#2457C5",
          emptyMessage: "No categorized documents yet.",
        }
      );

      window.Charts.renderHorizontalBars(
        document.getElementById("an-chart-contributors"),
        userRows.map((r) => ({
          label: r.uploaded_by__username || "Unknown",
          value: r.active_count,
        })),
        {
          unit: "docs",
          singleColor: "#2457C5",
          emptyMessage: "No uploader activity yet.",
        }
      );

      renderLeaderboard("an-most-viewed-tbody", viewedRows, "view_count", "Views");
      renderLeaderboard(
        "an-most-downloaded-tbody",
        downloadedRows,
        "download_count",
        "Downloads"
      );
    } catch (err) {
      alertBox.innerHTML = window.UI.renderInlineAlert(
        err.message || "Failed to load analytics data."
      );
    } finally {
      window.UI.setButtonLoading(refreshBtn, false);
    }
  }

  async function init() {
    const user = await window.Auth.requireAuth();
    if (!user) return;

    document
      .getElementById("btn-refresh-analytics")
      .addEventListener("click", loadAnalytics);

    await loadAnalytics();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
