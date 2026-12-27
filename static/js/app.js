/**
 * DocuVault App Shell Bootstrap
 * Wires sidebar drawer, active nav state, global search redirect, and logout button.
 */
(function (global) {
  "use strict";

  function initSidebar() {
    const sidebar = document.getElementById("app-sidebar");
    const overlay = document.getElementById("sidebar-overlay");
    const toggleBtn = document.getElementById("mobile-menu-btn");
    const closeBtn = document.getElementById("sidebar-close-btn");

    const close = () => {
      if (sidebar) sidebar.classList.remove("is-open");
      if (overlay) overlay.classList.remove("is-open");
    };

    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        if (sidebar) sidebar.classList.toggle("is-open");
        if (overlay) overlay.classList.toggle("is-open");
      });
    }
    if (overlay) overlay.addEventListener("click", close);
    if (closeBtn) closeBtn.addEventListener("click", close);

    // Highlight active route in sidebar using exact or longest matching prefix
    const currentPath = window.location.pathname;
    const links = Array.from(document.querySelectorAll(".sidebar-nav .nav-link"));
    let bestMatch = null;
    let bestLen = -1;

    links.forEach((link) => {
      link.classList.remove("active");
      const href = link.getAttribute("href") || "";
      const exact = link.dataset.navExact === "true";
      if (currentPath === href) {
        bestMatch = link;
        bestLen = Infinity;
      } else if (!exact && href !== "/" && currentPath.startsWith(href) && href.length > bestLen) {
        bestMatch = link;
        bestLen = href.length;
      }
    });

    if (bestMatch) bestMatch.classList.add("active");
  }

  function initGlobalSearch() {
    const form = document.getElementById("topbar-search-form");
    const input = document.getElementById("topbar-search-input");
    if (!form || !input) return;

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const q = input.value.trim();
      if (!q) {
        window.location.href = "/documents/";
        return;
      }
      window.location.href = `/documents/?search=${encodeURIComponent(q)}`;
    });
  }

  function initLogout() {
    document.querySelectorAll("[data-logout-btn]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const confirmed = await global.UI.confirmDialog({
          title: "Sign out of DocuVault",
          message: "Your current session will be closed and your refresh token will be revoked.",
          confirmText: "Sign out",
          cancelText: "Stay signed in",
        });
        if (confirmed) {
          global.Auth.logout();
        }
      });
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (!document.getElementById("app-sidebar")) return;
    initSidebar();
    initGlobalSearch();
    initLogout();
  });
})(window);
