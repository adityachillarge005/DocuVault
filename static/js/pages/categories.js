/**
 * DocuVault Categories Controller
 * Browse categories with document counts and Admin create/edit/delete operations.
 */
(function () {
  "use strict";

  const state = {
    user: null,
    isAdmin: false,
    categories: [],
    docCountsByName: new Map(),
    filterText: "",
  };

  function renderGrid() {
    const tbody = document.getElementById("categories-tbody");
    const countLabel = document.getElementById("categories-count-label");

    const q = state.filterText.toLowerCase();
    const filtered = state.categories.filter(
      (c) =>
        !q ||
        c.name.toLowerCase().includes(q) ||
        (c.description || "").toLowerCase().includes(q)
    );

    countLabel.textContent = `${filtered.length} of ${state.categories.length} categories`;

    if (filtered.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="5">
            ${window.UI.renderEmptyState({
              icon: "folder",
              title: state.filterText ? "No matching categories" : "No categories yet",
              description: state.filterText
                ? "Try a different filter keyword."
                : state.isAdmin
                ? "Create your first category to start organizing documents."
                : "Ask an administrator to create document categories.",
              actionHtml:
                !state.filterText && state.isAdmin
                  ? '<button type="button" class="btn btn-primary btn-sm" id="empty-create-cat">New Category</button>'
                  : "",
            })}
          </td>
        </tr>
      `;
      const btn = document.getElementById("empty-create-cat");
      if (btn) btn.addEventListener("click", () => openCategoryModal(null));
      return;
    }

    tbody.innerHTML = filtered
      .map((cat) => {
        const count = state.docCountsByName.get(cat.name) || 0;
        return `
          <tr>
            <td>
              <a href="/documents/?category=${cat.id}" class="font-medium" style="color:var(--text-primary);">
                ${window.UI.escapeHtml(cat.name)}
              </a>
            </td>
            <td class="text-sm text-secondary">
              <span class="truncate" style="display:block;max-width:420px;">${window.UI.escapeHtml(cat.description || "—")}</span>
            </td>
            <td class="text-right tabular-nums text-sm" style="color:var(--text-primary);font-weight:500;">
              ${count}
            </td>
            <td class="text-xs text-muted tabular-nums" style="white-space:nowrap;">
              ${window.UI.formatDate(cat.created_at)}
            </td>
            <td class="text-right" style="white-space:nowrap;">
              <a href="/documents/?category=${cat.id}" class="text-sm font-medium" style="margin-right:${state.isAdmin ? "10px" : "0"};">Browse</a>
              ${
                state.isAdmin
                  ? `
                    <button type="button" class="btn btn-ghost btn-sm" data-edit-cat="${cat.id}">Edit</button>
                    <button type="button" class="btn btn-ghost btn-icon btn-sm text-danger" data-delete-cat="${cat.id}" title="Delete category" aria-label="Delete category">${window.UI.ICONS.trash}</button>
                  `
                  : ""
              }
            </td>
          </tr>
        `;
      })
      .join("");

    tbody.querySelectorAll("[data-edit-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cat = state.categories.find((c) => Number(c.id) === Number(btn.dataset.editCat));
        if (cat) openCategoryModal(cat);
      });
    });

    tbody.querySelectorAll("[data-delete-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cat = state.categories.find((c) => Number(c.id) === Number(btn.dataset.deleteCat));
        if (cat) confirmDeleteCategory(cat);
      });
    });
  }

  function openCategoryModal(category) {
    const isEdit = Boolean(category);
    window.UI.openModal({
      title: isEdit ? "Edit Category" : "New Category",
      bodyHtml: `
        <div id="cat-modal-alert"></div>
        <form id="category-form">
          <div class="form-group">
            <label class="form-label" for="cat-name">Name<span class="required">*</span></label>
            <input type="text" id="cat-name" name="name" class="input" maxlength="100" value="${window.UI.escapeHtml(isEdit ? category.name : "")}" placeholder="e.g. Engineering, Legal, HR" required>
          </div>
          <div class="form-group">
            <label class="form-label" for="cat-desc">Description</label>
            <textarea id="cat-desc" name="description" class="textarea" rows="3" placeholder="What types of documents belong in this category?">${window.UI.escapeHtml(isEdit ? category.description : "")}</textarea>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" data-modal-close>Cancel</button>
        <button type="button" class="btn btn-primary" id="save-category-btn">${isEdit ? "Save Changes" : "Create Category"}</button>
      `,
      onOpen: (modal) => {
        const form = modal.querySelector("#category-form");
        const saveBtn = modal.querySelector("#save-category-btn");
        const alertBox = modal.querySelector("#cat-modal-alert");

        saveBtn.addEventListener("click", async () => {
          alertBox.innerHTML = "";
          window.UI.showFormErrors(form, {});
          const name = form.name.value.trim();
          const description = form.description.value.trim();
          if (!name) {
            window.UI.showFormErrors(form, { name: "Category name is required." });
            return;
          }

          window.UI.setButtonLoading(saveBtn, true, isEdit ? "Saving..." : "Creating...");
          try {
            if (isEdit) {
              await window.API.categories.update(category.id, { name, description });
              window.UI.toast(`Category "${name}" updated.`, "success");
            } else {
              await window.API.categories.create({ name, description });
              window.UI.toast(`Category "${name}" created.`, "success");
            }
            window.UI.invalidateCategoriesCache();
            window.UI.closeModal();
            await loadData();
          } catch (err) {
            if (err.fieldErrors) window.UI.showFormErrors(form, err.fieldErrors);
            alertBox.innerHTML = window.UI.renderInlineAlert(
              err.message || "Unable to save category."
            );
          } finally {
            window.UI.setButtonLoading(saveBtn, false);
          }
        });
      },
    });
  }

  async function confirmDeleteCategory(category) {
    const confirmed = await window.UI.confirmDialog({
      title: "Delete category",
      message: `Delete "${category.name}"? Note: categories with associated documents are protected by the database and cannot be deleted until documents are moved.`,
      confirmText: "Delete",
      danger: true,
    });
    if (!confirmed) return;

    try {
      await window.API.categories.remove(category.id);
      window.UI.invalidateCategoriesCache();
      window.UI.toast(`Category "${category.name}" deleted.`, "success");
      await loadData();
    } catch (err) {
      window.UI.toast(
        err.message || "Cannot delete this category (it may still have documents).",
        "error"
      );
    }
  }

  async function loadData() {
    const alertBox = document.getElementById("categories-alert");
    alertBox.innerHTML = "";
    try {
      const [catsData, statsRes] = await Promise.allSettled([
        window.UI.loadCategoriesMap(true),
        window.API.analytics.byCategory(),
      ]);

      state.categories = catsData.status === "fulfilled" ? catsData.value.list : [];
      state.docCountsByName = new Map();
      if (statsRes.status === "fulfilled" && statsRes.value) {
        (statsRes.value.category_based_count || []).forEach((row) => {
          state.docCountsByName.set(row.category__name, Number(row.doc_count) || 0);
        });
      }
      renderGrid();
    } catch (err) {
      alertBox.innerHTML = window.UI.renderInlineAlert(
        err.message || "Failed to load categories."
      );
    }
  }

  async function init() {
    state.user = await window.Auth.requireAuth();
    if (!state.user) return;
    state.isAdmin = window.Auth.isAdmin(state.user);

    document.getElementById("categories-search").addEventListener(
      "input",
      window.UI.debounce((e) => {
        state.filterText = e.target.value.trim();
        renderGrid();
      }, 150)
    );

    if (state.isAdmin) {
      document
        .getElementById("btn-create-category")
        .addEventListener("click", () => openCategoryModal(null));
    }

    await loadData();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
