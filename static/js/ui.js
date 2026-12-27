/**
 * DocuVault Reusable UI Utilities
 * XSS-safe escaping, SVG icons, toast notifications, modal dialogs,
 * date/size formatters, and shared metadata label helpers.
 */
(function (global) {
  "use strict";

  const ICONS = {
    file: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>',
    fileText: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><line x1="10" y1="9" x2="8" y2="9"/></svg>',
    folder: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>',
    tag: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"/><path d="M7 7h.01"/></svg>',
    download: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    upload: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
    eye: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>',
    trash: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
    edit: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>',
    plus: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    x: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    search: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
    check: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    alertCircle: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
    shield: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    history: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg>',
    external: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>',
  };

  function escapeHtml(value) {
    if (value === null || value === undefined) return "";
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatDate(isoString, includeTime = false) {
    if (!isoString) return "—";
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return "—";
    const opts = { year: "numeric", month: "short", day: "numeric" };
    if (includeTime) {
      opts.hour = "2-digit";
      opts.minute = "2-digit";
    }
    return date.toLocaleDateString("en-US", opts);
  }

  function formatRelativeTime(isoString) {
    if (!isoString) return "—";
    const date = new Date(isoString);
    const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
    if (diffSec < 60) return "Just now";
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;
    return formatDate(isoString);
  }

  function formatMonthLabel(isoString) {
    if (!isoString) return "—";
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return String(isoString);
    return date.toLocaleDateString("en-US", { month: "short", year: "numeric" });
  }

  function formatBytes(bytes) {
    const n = Number(bytes);
    if (!Number.isFinite(n) || n < 0) return "—";
    if (n === 0) return "0 B";
    const units = ["B", "KB", "MB", "GB"];
    const idx = Math.min(Math.floor(Math.log(n) / Math.log(1024)), units.length - 1);
    const value = n / Math.pow(1024, idx);
    return `${value >= 10 || idx === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[idx]}`;
  }

  function getFileTypeBadge(fileType) {
    const t = String(fileType || "").toUpperCase();
    if (t === "PDF") return '<span class="badge badge-pdf">PDF</span>';
    if (t === "DOCX") return '<span class="badge badge-docx">DOCX</span>';
    if (t === "TEXT" || t === "TXT") return '<span class="badge badge-text">TXT</span>';
    return `<span class="badge badge-neutral">${escapeHtml(t || "FILE")}</span>`;
  }

  function formatOwnerLabel(userId, currentUser) {
    if (userId === null || userId === undefined) return "Unknown";
    if (currentUser && Number(currentUser.id) === Number(userId)) {
      return `${escapeHtml(currentUser.username)} (You)`;
    }
    return `User #${escapeHtml(userId)}`;
  }

  function setButtonLoading(btn, isLoading, loadingText = "Please wait...") {
    if (!btn) return;
    if (isLoading) {
      if (!btn.dataset.originalHtml) {
        btn.dataset.originalHtml = btn.innerHTML;
      }
      btn.disabled = true;
      btn.innerHTML = `<span class="spinner" aria-hidden="true"></span><span>${escapeHtml(loadingText)}</span>`;
    } else {
      btn.disabled = false;
      if (btn.dataset.originalHtml) {
        btn.innerHTML = btn.dataset.originalHtml;
      }
    }
  }

  function debounce(fn, delay = 300) {
    let timer = null;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  }

  /* ------------------------------------------------------------------------
   * Toast Notifications
   * ------------------------------------------------------------------------ */
  function getToastContainer() {
    let container = document.getElementById("toast-container");
    if (!container) {
      container = document.createElement("div");
      container.id = "toast-container";
      container.className = "toast-container";
      container.setAttribute("aria-live", "polite");
      document.body.appendChild(container);
    }
    return container;
  }

  function toast(message, type = "info", duration = 4000) {
    const container = getToastContainer();
    const el = document.createElement("div");
    el.className = `toast toast-${type}`;

    const iconColor =
      type === "success"
        ? "var(--success-600)"
        : type === "error"
        ? "var(--danger-600)"
        : type === "warning"
        ? "var(--warning-600)"
        : "var(--brand-600)";

    const iconSvg = type === "success" ? ICONS.check : ICONS.alertCircle;

    el.innerHTML = `
      <span style="color:${iconColor};display:inline-flex;margin-top:1px;">${iconSvg}</span>
      <span style="flex:1;">${escapeHtml(message)}</span>
      <button type="button" class="toast-close" aria-label="Dismiss notification">${ICONS.x}</button>
    `;

    const dismiss = () => {
      el.style.opacity = "0";
      el.style.transform = "translateY(8px)";
      setTimeout(() => el.remove(), 200);
    };

    el.querySelector(".toast-close").addEventListener("click", dismiss);
    container.appendChild(el);

    if (duration > 0) {
      setTimeout(dismiss, duration);
    }
  }

  /* ------------------------------------------------------------------------
   * Modal System
   * ------------------------------------------------------------------------ */
  function openModal({ title, bodyHtml, footerHtml = "", size = "md", onOpen = null }) {
    closeModal();

    const root = document.getElementById("modal-root") || document.body;
    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop";
    backdrop.id = "active-modal-backdrop";
    backdrop.innerHTML = `
      <div class="modal ${size === "lg" ? "modal-lg" : ""}" role="dialog" aria-modal="true" aria-labelledby="active-modal-title">
        <div class="modal-header">
          <h3 class="modal-title" id="active-modal-title">${escapeHtml(title)}</h3>
          <button type="button" class="btn btn-ghost btn-icon btn-sm" data-modal-close aria-label="Close modal">${ICONS.x}</button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
        ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ""}
      </div>
    `;

    const onKeyDown = (e) => {
      if (e.key === "Escape") closeModal();
    };
    backdrop._onKeyDown = onKeyDown;
    document.addEventListener("keydown", onKeyDown);

    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop || e.target.closest("[data-modal-close]")) {
        closeModal();
      }
    });

    root.appendChild(backdrop);
    if (typeof onOpen === "function") {
      onOpen(backdrop);
    }
    return backdrop;
  }

  function closeModal() {
    const backdrop = document.getElementById("active-modal-backdrop");
    if (backdrop) {
      if (backdrop._onKeyDown) {
        document.removeEventListener("keydown", backdrop._onKeyDown);
      }
      backdrop.remove();
    }
  }

  function confirmDialog({
    title = "Confirm Action",
    message = "Are you sure you want to continue?",
    confirmText = "Confirm",
    cancelText = "Cancel",
    danger = false,
  }) {
    return new Promise((resolve) => {
      let resolved = false;
      const done = (value) => {
        if (resolved) return;
        resolved = true;
        closeModal();
        resolve(value);
      };

      const backdrop = openModal({
        title,
        bodyHtml: `<p class="text-secondary" style="line-height:1.6;">${escapeHtml(message)}</p>`,
        footerHtml: `
          <button type="button" class="btn btn-secondary" data-confirm-cancel>${escapeHtml(cancelText)}</button>
          <button type="button" class="btn ${danger ? "btn-danger" : "btn-primary"}" data-confirm-ok>${escapeHtml(confirmText)}</button>
        `,
        onOpen: (el) => {
          el.querySelector("[data-confirm-ok]").addEventListener("click", () => done(true));
          el.querySelector("[data-confirm-cancel]").addEventListener("click", () => done(false));
          el.querySelector("[data-modal-close]").addEventListener("click", () => done(false));
          el.addEventListener("click", (e) => {
            if (e.target === el) done(false);
          });
        },
      });
      if (!backdrop) resolve(false);
    });
  }

  /* ------------------------------------------------------------------------
   * Shared Empty / Alert / Skeleton Renderers
   * ------------------------------------------------------------------------ */
  function renderEmptyState({ icon = "file", title, description, actionHtml = "" }) {
    return `
      <div class="empty-state">
        <div class="empty-state-icon">${ICONS[icon] || ICONS.file}</div>
        <h3>${escapeHtml(title)}</h3>
        <p>${escapeHtml(description)}</p>
        ${actionHtml}
      </div>
    `;
  }

  function renderTableSkeleton(cols = 5, rows = 5) {
    let html = "";
    for (let r = 0; r < rows; r++) {
      html += "<tr>";
      for (let c = 0; c < cols; c++) {
        const w = c === 0 ? "70%" : c === cols - 1 ? "48px" : "55%";
        html += `<td><span class="skeleton" style="height:14px;width:${w};"></span></td>`;
      }
      html += "</tr>";
    }
    return html;
  }

  function renderInlineAlert(message, type = "error") {
    return `
      <div class="alert alert-${type}" role="alert">
        <span style="display:inline-flex;margin-top:2px;">${type === "success" ? ICONS.check : ICONS.alertCircle}</span>
        <div>${escapeHtml(message)}</div>
      </div>
    `;
  }

  function showFormErrors(form, fieldErrors = {}) {
    if (!form) return;
    form.querySelectorAll(".form-error[data-field-error]").forEach((el) => el.remove());
    form.querySelectorAll(".is-invalid").forEach((el) => el.classList.remove("is-invalid"));

    Object.entries(fieldErrors).forEach(([field, msg]) => {
      const input = form.querySelector(`[name="${field}"]`);
      if (input) {
        input.classList.add("is-invalid");
        const err = document.createElement("span");
        err.className = "form-error";
        err.dataset.fieldError = field;
        err.textContent = msg;
        const group = input.closest(".form-group");
        if (group) group.appendChild(err);
        else input.insertAdjacentElement("afterend", err);
      }
    });
  }

  /* ------------------------------------------------------------------------
   * Category Map Cache Helper
   * ------------------------------------------------------------------------ */
  let categoryCache = null;
  async function loadCategoriesMap(force = false) {
    if (categoryCache && !force) return categoryCache;
    const list = await global.API.categories.list();
    const map = new Map();
    (Array.isArray(list) ? list : []).forEach((c) => map.set(Number(c.id), c));
    categoryCache = { list: Array.isArray(list) ? list : [], map };
    return categoryCache;
  }

  function invalidateCategoriesCache() {
    categoryCache = null;
  }

  global.UI = {
    ICONS,
    escapeHtml,
    formatDate,
    formatRelativeTime,
    formatMonthLabel,
    formatBytes,
    getFileTypeBadge,
    formatOwnerLabel,
    setButtonLoading,
    debounce,
    toast,
    openModal,
    closeModal,
    confirmDialog,
    renderEmptyState,
    renderTableSkeleton,
    renderInlineAlert,
    showFormErrors,
    loadCategoriesMap,
    invalidateCategoriesCache,
  };
})(window);
