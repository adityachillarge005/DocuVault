/**
 * DocuVault App Shell Bootstrap (Presentation-only navigation behavior)
 * Wires responsive top navigation dropdown, active underline link state, and logout action.
 */
(function (global) {
  "use strict";

  function initTopNav() {
    const toggleBtn = document.getElementById("mobile-menu-btn");
    const mobilePanel = document.getElementById("mobile-nav-panel");

    if (toggleBtn && mobilePanel) {
      const setOpen = (open) => {
        mobilePanel.classList.toggle("is-open", open);
        toggleBtn.setAttribute("aria-expanded", String(open));
      };

      toggleBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const isOpen = mobilePanel.classList.contains("is-open");
        setOpen(!isOpen);
      });

      document.addEventListener("click", (e) => {
        if (!mobilePanel.contains(e.target) && !toggleBtn.contains(e.target)) {
          setOpen(false);
        }
      });

      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") setOpen(false);
      });

      window.addEventListener("resize", () => {
        if (window.innerWidth > 820) setOpen(false);
      });
    }

    // Highlight active route using exact match or longest matching prefix
    const currentPath = window.location.pathname;
    const navGroups = [
      Array.from(document.querySelectorAll(".topnav-links .topnav-link")),
      Array.from(document.querySelectorAll(".mobile-nav-links .mobile-nav-link")),
    ];

    navGroups.forEach((links) => {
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

      if (bestMatch) {
        bestMatch.classList.add("active");
        bestMatch.setAttribute("aria-current", "page");
      }
    });
  }

  function initLogout() {
    document.querySelectorAll("[data-logout-btn]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const confirmed = await global.UI.confirmDialog({
          title: "Sign out",
          message: "Your current session will end and your refresh token will be revoked.",
          confirmText: "Sign out",
          cancelText: "Cancel",
        });
        if (confirmed) {
          global.Auth.logout();
        }
      });
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (!document.getElementById("app-topnav")) return;
    initTopNav();
    initLogout();
  });
})(window);
