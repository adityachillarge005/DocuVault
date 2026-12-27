/**
 * DocuVault Document Details Controller
 * Loads metadata (logs VIEW), version history, extracted text preview,
 * tags, authenticated downloads (logs DOWNLOAD), new version upload, and soft delete.
 */
(function () {
  "use strict";

  const state = {
    user: null,
    docId: null,
    doc: null,
    versions: [],
    assignedTags: [],
    allTags: [],
    categoriesMap: new Map(),
    canManage: false,
  };

  function getDocIdFromPage() {
    const el = document.getElementById("detail-content");
    if (el && el.dataset.docId && /^\d+$/.test(el.dataset.docId)) {
      return Number(el.dataset.docId);
    }
    const match = window.location.pathname.match(/\/documents\/(\d+)\//);
    return match ? Number(match[1]) : null;
  }

  function renderMetadata() {
    const doc = state.doc;
    const cat = state.categoriesMap.get(Number(doc.category));
    const catName = cat ? cat.name : `Category #${doc.category}`;

    document.title = `${doc.title} | DocuVault`;
    document.getElementById("breadcrumb-title").textContent = doc.title;
    document.getElementById("doc-title").textContent = doc.title;
    document.getElementById("doc-description").textContent =
      doc.description || "No description provided.";
    document.getElementById("doc-category-badge").textContent = catName;

    document.getElementById("meta-id").textContent = `#${doc.id}`;
    document.getElementById("meta-category").textContent = catName;
    document.getElementById("meta-owner").textContent = window.UI.formatOwnerLabel(
      doc.uploaded_by,
      state.user
    );
    document.getElementById("meta-created").textContent = window.UI.formatDate(
      doc.created_at,
      true
    );
    document.getElementById("meta-updated").textContent = window.UI.formatDate(
      doc.updated_at,
      true
    );

    const uploadVerBtn = document.getElementById("btn-upload-version");
    const deleteBtn = document.getElementById("btn-delete-doc");
    const manageTagsBtn = document.getElementById("btn-manage-tags");

    uploadVerBtn.classList.toggle("hidden", !state.canManage);
    deleteBtn.classList.toggle("hidden", !state.canManage);
    manageTagsBtn.classList.toggle("hidden", !state.canManage);
  }

  function renderVersions() {
    const tbody = document.getElementById("versions-tbody");
    const countBadge = document.getElementById("version-count-badge");
    const latestMeta = document.getElementById("meta-latest-version");
    const downloadLatestBtn = document.getElementById("btn-download-latest");

    const versions = state.versions;
    countBadge.textContent = `${versions.length} version${versions.length === 1 ? "" : "s"}`;

    if (versions.length === 0) {
      latestMeta.textContent = "None";
      downloadLatestBtn.disabled = true;
      tbody.innerHTML = `
        <tr>
          <td colspan="6">
            ${window.UI.renderEmptyState({
              icon: "history",
              title: "No versions uploaded",
              description: "Upload a file version to make this document downloadable.",
            })}
          </td>
        </tr>
      `;
      return;
    }

    const latest = versions[0]; // Backend orders by -version_number
    latestMeta.textContent = `v${latest.version_number} (${latest.file_type})`;
    downloadLatestBtn.disabled = false;
    downloadLatestBtn.onclick = () => triggerDownload(latest, downloadLatestBtn);

    tbody.innerHTML = versions
      .map(
        (v, idx) => `
          <tr>
            <td>
              <span class="font-semibold" style="color:var(--text-primary);">v${v.version_number}</span>
              ${idx === 0 ? '<span class="badge badge-success" style="margin-left:6px;">Latest</span>' : ""}
            </td>
            <td>
              <span class="truncate" style="display:block;max-width:220px;color:var(--text-primary);" title="${window.UI.escapeHtml(v.original_filename)}">
                ${window.UI.escapeHtml(v.original_filename)}
              </span>
            </td>
            <td>${window.UI.getFileTypeBadge(v.file_type)}</td>
            <td class="text-xs text-muted" style="white-space:nowrap;">${window.UI.formatBytes(v.file_size)}</td>
            <td class="text-xs text-muted" style="white-space:nowrap;">${window.UI.formatDate(v.created_at, true)}</td>
            <td class="text-right" style="white-space:nowrap;">
              <button type="button" class="btn btn-ghost btn-sm" data-preview-version="${v.version_number}">Preview text</button>
              <button type="button" class="btn btn-secondary btn-sm" data-download-version="${v.version_number}">Download</button>
            </td>
          </tr>
        `
      )
      .join("");

    // Default preview to latest version
    showTextPreview(latest);

    tbody.querySelectorAll("[data-preview-version]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const num = Number(btn.dataset.previewVersion);
        const found = versions.find((v) => Number(v.version_number) === num);
        if (found) showTextPreview(found);
      });
    });

    tbody.querySelectorAll("[data-download-version]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const num = Number(btn.dataset.downloadVersion);
        const found = versions.find((v) => Number(v.version_number) === num);
        if (found) triggerDownload(found, btn);
      });
    });
  }

  function showTextPreview(version) {
    const label = document.getElementById("preview-version-label");
    const box = document.getElementById("extracted-text-preview");
    label.textContent = `Extracted text from v${version.version_number} (${version.original_filename})`;
    const text = (version.extracted_text || "").trim();
    box.textContent = text || "No extractable text found for this file version.";
  }

  async function triggerDownload(version, btn) {
    window.UI.setButtonLoading(btn, true, "Downloading...");
    try {
      const savedName = await window.API.documents.downloadVersion(
        state.docId,
        version.version_number,
        version.original_filename
      );
      window.UI.toast(`Downloaded "${savedName}" (v${version.version_number}).`, "success");
    } catch (err) {
      window.UI.toast(err.message || "Download failed.", "error");
    } finally {
      window.UI.setButtonLoading(btn, false);
    }
  }

  function renderTags() {
    const container = document.getElementById("doc-tags-container");
    if (state.assignedTags.length === 0) {
      container.innerHTML = '<span class="text-xs text-muted">No tags assigned to this document.</span>';
      return;
    }

    container.innerHTML = state.assignedTags
      .map(
        (assoc) => `
          <span class="tag-chip">
            <span>${window.UI.escapeHtml(assoc.tag_name)}</span>
            ${
              state.canManage
                ? `<button type="button" class="tag-chip-remove" data-remove-tag="${assoc.tag}" title="Remove tag" aria-label="Remove tag">${window.UI.ICONS.x}</button>`
                : ""
            }
          </span>
        `
      )
      .join("");

    container.querySelectorAll("[data-remove-tag]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const tagId = Number(btn.dataset.removeTag);
        try {
          await window.API.documents.removeTag(state.docId, tagId);
          state.assignedTags = state.assignedTags.filter((a) => Number(a.tag) !== tagId);
          renderTags();
          window.UI.toast("Tag removed from document.", "success");
        } catch (err) {
          window.UI.toast(err.message || "Unable to remove tag.", "error");
        }
      });
    });
  }

  function openUploadVersionModal() {
    window.UI.openModal({
      title: "Upload New Version",
      bodyHtml: `
        <div id="version-modal-alert"></div>
        <p class="text-sm text-muted mb-4">
          A new revision will be appended to <strong>${window.UI.escapeHtml(state.doc.title)}</strong>. Previous versions remain preserved.
        </p>
        <form id="new-version-form">
          <div class="form-group">
            <label class="form-label" for="new-version-file">Select File (PDF, DOCX, TXT)<span class="required">*</span></label>
            <input type="file" id="new-version-file" name="file_path" class="input" style="padding-top:6px;" accept=".pdf,.docx,.txt" required>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" data-modal-close>Cancel</button>
        <button type="button" class="btn btn-primary" id="submit-new-version">Upload Version</button>
      `,
      onOpen: (modal) => {
        const submitBtn = modal.querySelector("#submit-new-version");
        const fileInput = modal.querySelector("#new-version-file");
        const alertBox = modal.querySelector("#version-modal-alert");

        submitBtn.addEventListener("click", async () => {
          alertBox.innerHTML = "";
          const file = fileInput.files?.[0];
          if (!file) {
            alertBox.innerHTML = window.UI.renderInlineAlert("Please choose a file to upload.");
            return;
          }
          const formData = new FormData();
          formData.append("file_path", file);

          window.UI.setButtonLoading(submitBtn, true, "Uploading...");
          try {
            const res = await window.API.documents.uploadVersion(state.docId, formData);
            window.UI.closeModal();
            window.UI.toast(
              `Version v${res?.version?.version_number || ""} uploaded successfully.`,
              "success"
            );
            const verData = await window.API.documents.getVersions(state.docId);
            state.versions = verData.version_history || [];
            renderVersions();
          } catch (err) {
            alertBox.innerHTML = window.UI.renderInlineAlert(
              err.message || "Failed to upload new version."
            );
          } finally {
            window.UI.setButtonLoading(submitBtn, false);
          }
        });
      },
    });
  }

  async function openAssignTagsModal() {
    try {
      state.allTags = await window.API.tags.list();
    } catch {
      window.UI.toast("Unable to load tags.", "error");
      return;
    }

    const assignedSet = new Set(state.assignedTags.map((a) => Number(a.tag)));
    const available = state.allTags.filter((t) => !assignedSet.has(Number(t.id)));

    if (state.allTags.length === 0) {
      window.UI.toast("No tags exist yet. An Admin can create tags first.", "info");
      return;
    }

    if (available.length === 0) {
      window.UI.toast("All available tags are already assigned to this document.", "info");
      return;
    }

    const selected = new Set();

    window.UI.openModal({
      title: "Assign Tags",
      bodyHtml: `
        <div id="assign-tags-alert"></div>
        <p class="text-sm text-muted mb-3">Select one or more tags to attach to this document:</p>
        <div class="tag-picker-list">
          ${available
            .map(
              (tag) => `
                <label class="tag-picker-item" data-picker-label="${tag.id}">
                  <input type="checkbox" value="${tag.id}" style="accent-color:var(--brand-600);">
                  <span class="font-medium text-sm">${window.UI.escapeHtml(tag.name)}</span>
                </label>
              `
            )
            .join("")}
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" data-modal-close>Cancel</button>
        <button type="button" class="btn btn-primary" id="submit-assign-tags">Assign Selected</button>
      `,
      onOpen: (modal) => {
        modal.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
          cb.addEventListener("change", () => {
            const id = Number(cb.value);
            const lbl = modal.querySelector(`[data-picker-label="${id}"]`);
            if (cb.checked) {
              selected.add(id);
              lbl.classList.add("is-selected");
            } else {
              selected.delete(id);
              lbl.classList.remove("is-selected");
            }
          });
        });

        const submitBtn = modal.querySelector("#submit-assign-tags");
        const alertBox = modal.querySelector("#assign-tags-alert");
        submitBtn.addEventListener("click", async () => {
          alertBox.innerHTML = "";
          if (selected.size === 0) {
            alertBox.innerHTML = window.UI.renderInlineAlert("Please select at least one tag.");
            return;
          }
          window.UI.setButtonLoading(submitBtn, true, "Assigning...");
          try {
            const res = await window.API.documents.assignTags(state.docId, Array.from(selected));
            state.assignedTags = res.tags || [];
            window.UI.closeModal();
            renderTags();
            window.UI.toast("Tags assigned successfully.", "success");
          } catch (err) {
            alertBox.innerHTML = window.UI.renderInlineAlert(
              err.message || "Failed to assign tags."
            );
          } finally {
            window.UI.setButtonLoading(submitBtn, false);
          }
        });
      },
    });
  }

  async function handleDeleteDocument() {
    const confirmed = await window.UI.confirmDialog({
      title: "Delete document",
      message: `Are you sure you want to soft-delete "${state.doc.title}"? It will be removed from search and document listings.`,
      confirmText: "Delete document",
      danger: true,
    });
    if (!confirmed) return;

    try {
      await window.API.documents.softDelete(state.docId);
      window.UI.toast("Document deleted successfully.", "success");
      window.location.href = "/documents/";
    } catch (err) {
      window.UI.toast(err.message || "Unable to delete document.", "error");
    }
  }

  async function init() {
    state.user = await window.Auth.requireAuth();
    if (!state.user) return;

    state.docId = getDocIdFromPage();
    const loadingEl = document.getElementById("detail-loading");
    const contentEl = document.getElementById("detail-content");
    const alertBox = document.getElementById("detail-alert");

    if (!state.docId) {
      loadingEl.classList.add("hidden");
      alertBox.innerHTML = window.UI.renderInlineAlert("Invalid document ID.");
      return;
    }

    try {
      const [doc, versionsRes, tagsRes, catsData] = await Promise.all([
        window.API.documents.get(state.docId),
        window.API.documents.getVersions(state.docId),
        window.API.documents.getTags(state.docId),
        window.UI.loadCategoriesMap(),
      ]);

      state.doc = doc;
      state.versions = versionsRes.version_history || [];
      state.assignedTags = Array.isArray(tagsRes) ? tagsRes : [];
      state.categoriesMap = catsData.map;
      state.canManage = window.Auth.canManageDocument(state.user, doc);

      loadingEl.classList.add("hidden");
      contentEl.classList.remove("hidden");

      renderMetadata();
      renderVersions();
      renderTags();

      document
        .getElementById("btn-upload-version")
        .addEventListener("click", openUploadVersionModal);
      document
        .getElementById("btn-manage-tags")
        .addEventListener("click", openAssignTagsModal);
      document
        .getElementById("btn-delete-doc")
        .addEventListener("click", handleDeleteDocument);
    } catch (err) {
      loadingEl.classList.add("hidden");
      const msg =
        err.status === 404
          ? "Document not found or has been deleted."
          : err.message || "Unable to load document details.";
      alertBox.innerHTML = `
        ${window.UI.renderInlineAlert(msg)}
        <a href="/documents/" class="btn btn-secondary btn-sm">&larr; Back to Documents</a>
      `;
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
