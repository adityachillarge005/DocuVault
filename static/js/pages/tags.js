/**
 * DocuVault Tags Management Controller
 * Employees can view tags; Admins can create, rename, and delete tags.
 */
(function () {
  "use strict";

  const state = {
    user: null,
    isAdmin: false,
    tags: [],
    filterText: "",
  };

  function renderTable() {
    const tbody = document.getElementById("tags-tbody");
    const countLabel = document.getElementById("tags-count-label");
    const colSpan = state.isAdmin ? 4 : 3;

    const q = state.filterText.toLowerCase();
    const filtered = state.tags.filter((t) => !q || t.name.toLowerCase().includes(q));
    countLabel.textContent = `${filtered.length} of ${state.tags.length} tags`;

    if (filtered.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="${colSpan}">
            ${window.UI.renderEmptyState({
              icon: "tag",
              title: state.filterText ? "No matching tags" : "No tags created yet",
              description: state.filterText
                ? "Try a different search term."
                : state.isAdmin
                ? "Create tags to help employees classify documents across categories."
                : "No workspace tags have been configured by an administrator yet.",
              actionHtml:
                !state.filterText && state.isAdmin
                  ? '<button type="button" class="btn btn-primary btn-sm" id="empty-create-tag">New Tag</button>'
                  : "",
            })}
          </td>
        </tr>
      `;
      const btn = document.getElementById("empty-create-tag");
      if (btn) btn.addEventListener("click", () => openTagModal(null));
      return;
    }

    tbody.innerHTML = filtered
      .map(
        (tag) => `
          <tr>
            <td>
              <span class="tag-chip">
                <span style="color:var(--brand-600);display:inline-flex;">${window.UI.ICONS.tag}</span>
                <span>${window.UI.escapeHtml(tag.name)}</span>
              </span>
            </td>
            <td class="text-mono text-xs text-muted">#${tag.id}</td>
            <td class="text-xs text-muted">${window.UI.formatDate(tag.created_at, true)}</td>
            ${
              state.isAdmin
                ? `
                  <td class="text-right" style="white-space:nowrap;">
                    <button type="button" class="btn btn-ghost btn-sm" data-edit-tag="${tag.id}">Rename</button>
                    <button type="button" class="btn btn-ghost btn-icon btn-sm text-danger" data-delete-tag="${tag.id}" title="Delete tag" aria-label="Delete tag">${window.UI.ICONS.trash}</button>
                  </td>
                `
                : ""
            }
          </tr>
        `
      )
      .join("");

    tbody.querySelectorAll("[data-edit-tag]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tag = state.tags.find((t) => Number(t.id) === Number(btn.dataset.editTag));
        if (tag) openTagModal(tag);
      });
    });

    tbody.querySelectorAll("[data-delete-tag]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tag = state.tags.find((t) => Number(t.id) === Number(btn.dataset.deleteTag));
        if (tag) confirmDeleteTag(tag);
      });
    });
  }

  function openTagModal(tag) {
    const isEdit = Boolean(tag);
    window.UI.openModal({
      title: isEdit ? "Rename Tag" : "Create Tag",
      bodyHtml: `
        <div id="tag-modal-alert"></div>
        <form id="tag-form">
          <div class="form-group">
            <label class="form-label" for="tag-name">Tag Name<span class="required">*</span></label>
            <input type="text" id="tag-name" name="name" class="input" maxlength="100" value="${window.UI.escapeHtml(isEdit ? tag.name : "")}" placeholder="e.g. policy, confidential, Q4" required>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" data-modal-close>Cancel</button>
        <button type="button" class="btn btn-primary" id="save-tag-btn">${isEdit ? "Save Changes" : "Create Tag"}</button>
      `,
      onOpen: (modal) => {
        const form = modal.querySelector("#tag-form");
        const saveBtn = modal.querySelector("#save-tag-btn");
        const alertBox = modal.querySelector("#tag-modal-alert");

        form.addEventListener("submit", (e) => {
          e.preventDefault();
          saveBtn.click();
        });

        saveBtn.addEventListener("click", async () => {
          alertBox.innerHTML = "";
          window.UI.showFormErrors(form, {});
          const name = form.name.value.trim();
          if (!name) {
            window.UI.showFormErrors(form, { name: "Tag name is required." });
            return;
          }

          window.UI.setButtonLoading(saveBtn, true, isEdit ? "Saving..." : "Creating...");
          try {
            if (isEdit) {
              await window.API.tags.update(tag.id, { name });
              window.UI.toast(`Tag renamed to "${name}".`, "success");
            } else {
              await window.API.tags.create({ name });
              window.UI.toast(`Tag "${name}" created.`, "success");
            }
            window.UI.closeModal();
            await loadTags();
          } catch (err) {
            if (err.fieldErrors) window.UI.showFormErrors(form, err.fieldErrors);
            alertBox.innerHTML = window.UI.renderInlineAlert(
              err.message || "Unable to save tag."
            );
          } finally {
            window.UI.setButtonLoading(saveBtn, false);
          }
        });
      },
    });
  }

  async function confirmDeleteTag(tag) {
    const confirmed = await window.UI.confirmDialog({
      title: "Delete tag",
      message: `Delete tag "${tag.name}"? Tags currently assigned to documents may be protected until removed from those documents.`,
      confirmText: "Delete",
      danger: true,
    });
    if (!confirmed) return;

    try {
      await window.API.tags.remove(tag.id);
      window.UI.toast(`Tag "${tag.name}" deleted.`, "success");
      await loadTags();
    } catch (err) {
      window.UI.toast(
        err.message || "Cannot delete this tag (it may still be assigned to a document).",
        "error"
      );
    }
  }

  async function loadTags() {
    const tbody = document.getElementById("tags-tbody");
    const alertBox = document.getElementById("tags-alert");
    alertBox.innerHTML = "";
    tbody.innerHTML = window.UI.renderTableSkeleton(state.isAdmin ? 4 : 3, 5);

    try {
      const data = await window.API.tags.list();
      state.tags = Array.isArray(data) ? data : [];
      renderTable();
    } catch (err) {
      tbody.innerHTML = "";
      alertBox.innerHTML = window.UI.renderInlineAlert(err.message || "Failed to load tags.");
    }
  }

  async function init() {
    state.user = await window.Auth.requireAuth();
    if (!state.user) return;
    state.isAdmin = window.Auth.isAdmin(state.user);

    document.getElementById("tags-search").addEventListener(
      "input",
      window.UI.debounce((e) => {
        state.filterText = e.target.value.trim();
        renderTable();
      }, 150)
    );

    if (state.isAdmin) {
      document
        .getElementById("btn-create-tag")
        .addEventListener("click", () => openTagModal(null));
    }

    await loadTags();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
