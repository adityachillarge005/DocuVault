/**
 * DocuVault Authentication & Role Helpers
 * Manages session validation, login/register pages, logout, and role-based UI visibility.
 */
(function (global) {
  "use strict";

  let currentUserPromise = null;

  function isAdmin(user) {
    return Boolean(user && String(user.role).toUpperCase() === "ADMIN");
  }

  function canManageDocument(user, doc) {
    if (!user || !doc) return false;
    return isAdmin(user) || Number(user.id) === Number(doc.uploaded_by);
  }

  async function fetchCurrentUser(force = false) {
    const token = global.API.TokenStore.getAccess();
    const refresh = global.API.TokenStore.getRefresh();
    if (!token && !refresh) return null;

    if (!force && currentUserPromise) return currentUserPromise;

    currentUserPromise = (async () => {
      try {
        const user = await global.API.auth.me();
        global.API.TokenStore.setCachedUser(user);
        return user;
      } catch {
        currentUserPromise = null;
        return null;
      }
    })();

    return currentUserPromise;
  }

  async function requireAuth() {
    const user = await fetchCurrentUser();
    if (!user) {
      global.API.TokenStore.clear();
      const next = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.replace(`/login/?next=${next}`);
      return null;
    }
    applyRoleVisibility(user);
    return user;
  }

  function applyRoleVisibility(user) {
    const adminFlag = isAdmin(user);
    document.querySelectorAll("[data-admin-only]").forEach((el) => {
      el.classList.toggle("hidden", !adminFlag);
    });
    document.querySelectorAll("[data-employee-only]").forEach((el) => {
      el.classList.toggle("hidden", adminFlag);
    });

    // Populate user identity placeholders in app shell
    const initials = (user.username || "U").slice(0, 2).toUpperCase();
    document.querySelectorAll("[data-user-initials]").forEach((el) => {
      el.textContent = initials;
    });
    document.querySelectorAll("[data-user-name]").forEach((el) => {
      el.textContent = user.username || "";
    });
    document.querySelectorAll("[data-user-role]").forEach((el) => {
      el.textContent = adminFlag ? "Admin" : "Employee";
    });
    document.querySelectorAll("[data-role-pill]").forEach((el) => {
      el.textContent = adminFlag ? "Admin" : "Employee";
      el.classList.toggle("is-admin", adminFlag);
    });
  }

  async function logout() {
    const refresh = global.API.TokenStore.getRefresh();
    try {
      if (refresh && global.API.TokenStore.getAccess()) {
        await global.API.auth.logout(refresh);
      }
    } catch {
      // Proceed with local cleanup even if token was already expired/blacklisted
    } finally {
      global.API.TokenStore.clear();
      currentUserPromise = null;
      window.location.href = "/login/";
    }
  }

  function getSafeNextUrl() {
    const params = new URLSearchParams(window.location.search);
    const next = params.get("next");
    if (next && next.startsWith("/") && !next.startsWith("//")) {
      return next;
    }
    return "/dashboard/";
  }

  /* ------------------------------------------------------------------------
   * Login Page Controller
   * ------------------------------------------------------------------------ */
  function initLoginPage() {
    const form = document.getElementById("login-form");
    if (!form) return;

    // Redirect authenticated users directly to dashboard
    if (global.API.TokenStore.getAccess() || global.API.TokenStore.getRefresh()) {
      fetchCurrentUser().then((user) => {
        if (user) window.location.replace(getSafeNextUrl());
      });
    }

    const alertBox = document.getElementById("login-alert");
    const submitBtn = document.getElementById("login-submit");

    // Show registration success message if redirected from register
    const params = new URLSearchParams(window.location.search);
    if (params.get("registered") === "1" && alertBox) {
      alertBox.innerHTML = global.UI.renderInlineAlert(
        "Account created successfully. Please sign in with your credentials.",
        "success"
      );
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (alertBox) alertBox.innerHTML = "";
      global.UI.showFormErrors(form, {});

      const username = form.username.value.trim();
      const password = form.password.value;

      if (!username || !password) {
        if (alertBox) {
          alertBox.innerHTML = global.UI.renderInlineAlert("Please enter both username and password.");
        }
        return;
      }

      global.UI.setButtonLoading(submitBtn, true, "Signing in...");
      try {
        const tokens = await global.API.auth.login(username, password);
        global.API.TokenStore.setTokens(tokens.access, tokens.refresh);
        const user = await global.API.auth.me();
        global.API.TokenStore.setCachedUser(user);
        window.location.href = getSafeNextUrl();
      } catch (err) {
        if (alertBox) {
          const msg =
            err.status === 401
              ? "Invalid username or password. Please try again."
              : err.message || "Unable to sign in.";
          alertBox.innerHTML = global.UI.renderInlineAlert(msg, "error");
        }
      } finally {
        global.UI.setButtonLoading(submitBtn, false);
      }
    });
  }

  /* ------------------------------------------------------------------------
   * Register Page Controller
   * ------------------------------------------------------------------------ */
  function initRegisterPage() {
    const form = document.getElementById("register-form");
    if (!form) return;

    const alertBox = document.getElementById("register-alert");
    const submitBtn = document.getElementById("register-submit");

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (alertBox) alertBox.innerHTML = "";
      global.UI.showFormErrors(form, {});

      const payload = {
        username: form.username.value.trim(),
        email: form.email.value.trim(),
        password: form.password.value,
        confirm_password: form.confirm_password.value,
      };

      if (payload.password !== payload.confirm_password) {
        global.UI.showFormErrors(form, { confirm_password: "Passwords do not match." });
        return;
      }

      global.UI.setButtonLoading(submitBtn, true, "Creating account...");
      try {
        await global.API.auth.register(payload);
        window.location.href = "/login/?registered=1";
      } catch (err) {
        if (err.fieldErrors && Object.keys(err.fieldErrors).length > 0) {
          global.UI.showFormErrors(form, err.fieldErrors);
        }
        if (alertBox) {
          alertBox.innerHTML = global.UI.renderInlineAlert(
            err.message || "Registration failed. Please check the fields below.",
            "error"
          );
        }
      } finally {
        global.UI.setButtonLoading(submitBtn, false);
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    const page = document.body.dataset.page;
    if (page === "login") initLoginPage();
    if (page === "register") initRegisterPage();
  });

  global.Auth = {
    isAdmin,
    canManageDocument,
    fetchCurrentUser,
    requireAuth,
    applyRoleVisibility,
    logout,
  };
})(window);
