/**
 * DocuVault Upload Document Controller
 * Handles drag-and-drop file selection, validation, FormData upload to
 * POST /api/documents/upload/, and optional post-upload tag assignment.
 */
(function () {
  "use strict";

  const ALLOWED_EXT = ["pdf", "docx", "txt"];
  let selectedFile = null;
  let selectedTagIds = new Set();

  function getFileExt(name) {
    const idx = name.lastIndexOf(".");
    return idx >= 0 ? name.slice(idx + 1).toLowerCase() : "";
  }

  function renderSelectedFile(file) {
    const preview = document.getElementById("selected-file-preview");
    if (!file) {
      preview.classList.add("hidden");
      preview.innerHTML = "";
      return;
    }

    const ext = getFileExt(file.name).toUpperCase();
    preview.classList.remove("hidden");
    preview.innerHTML = `
      <div class="selected-file-card">
        <span class="table-doc-icon">${window.UI.ICONS.fileText}</span>
        <div style="min-width:0;flex:1;">
          <div class="font-medium text-sm truncate" style="color:var(--text-primary);">${window.UI.escapeHtml(file.name)}</div>
          <div class="text-xs text-muted mt-1 flex items-center gap-2">
            ${window.UI.getFileTypeBadge(ext === "TXT" ? "TEXT" : ext)}
            <span>${window.UI.formatBytes(file.size)}</span>
          </div>
        </div>
        <button type="button" class="btn btn-ghost btn-icon btn-sm" id="remove-selected-file" aria-label="Remove file">${window.UI.ICONS.x}</button>
      </div>
    `;

    document.getElementById("remove-selected-file").addEventListener("click", () => {
      selectedFile = null;
      document.getElementById("upload-file").value = "";
      renderSelectedFile(null);
    });
  }

  function handleFileSelection(file) {
    const alertBox = document.getElementById("upload-alert");
    alertBox.innerHTML = "";
    if (!file) return;

    const ext = getFileExt(file.name);
    if (!ALLOWED_EXT.includes(ext)) {
      selectedFile = null;
      document.getElementById("upload-file").value = "";
      renderSelectedFile(null);
      alertBox.innerHTML = window.UI.renderInlineAlert(
        `Unsupported file format ".${ext || "unknown"}". Please upload a PDF, DOCX, or TXT file.`
      );
      return;
    }

    selectedFile = file;
    renderSelectedFile(file);

    // Helpful UX: auto-fill title from filename if title input is empty
    const titleInput = document.getElementById("upload-title");
    if (titleInput && !titleInput.value.trim()) {
      const baseName = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
      titleInput.value = baseName;
    }
  }

  async function loadCategoriesAndTags() {
    const catSelect = document.getElementById("upload-category");
    const tagsList = document.getElementById("upload-tags-list");

    const [catsRes, tagsRes] = await Promise.allSettled([
      window.UI.loadCategoriesMap(true),
      window.API.tags.list(),
    ]);

    if (catsRes.status === "fulfilled" && catsRes.value.list.length > 0) {
      catSelect.innerHTML =
        '<option value="">Select a category...</option>' +
        catsRes.value.list
          .map((c) => `<option value="${c.id}">${window.UI.escapeHtml(c.name)}</option>`)
          .join("");
    } else {
      catSelect.innerHTML = '<option value="">No categories available (ask an Admin)</option>';
    }

    if (tagsRes.status === "fulfilled" && Array.isArray(tagsRes.value) && tagsRes.value.length > 0) {
      tagsList.innerHTML = tagsRes.value
        .map(
          (tag) => `
            <button type="button" class="tag-chip" data-tag-toggle="${tag.id}" style="cursor:pointer;">
              <span>${window.UI.escapeHtml(tag.name)}</span>
            </button>
          `
        )
        .join("");

      tagsList.querySelectorAll("[data-tag-toggle]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = Number(btn.dataset.tagToggle);
          if (selectedTagIds.has(id)) {
            selectedTagIds.delete(id);
            btn.style.backgroundColor = "";
            btn.style.borderColor = "";
            btn.style.color = "";
          } else {
            selectedTagIds.add(id);
            btn.style.backgroundColor = "var(--brand-50)";
            btn.style.borderColor = "var(--brand-600)";
            btn.style.color = "var(--brand-700)";
          }
        });
      });
    } else {
      tagsList.innerHTML = '<span class="text-xs text-muted">No tags available yet.</span>';
    }
  }

  function bindDropzone() {
    const dropzone = document.getElementById("upload-dropzone");
    const fileInput = document.getElementById("upload-file");

    fileInput.addEventListener("change", () => {
      handleFileSelection(fileInput.files[0]);
    });

    ["dragenter", "dragover"].forEach((evt) => {
      dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropzone.classList.add("is-dragover");
      });
    });

    ["dragleave", "drop"].forEach((evt) => {
      dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropzone.classList.remove("is-dragover");
      });
    });

    dropzone.addEventListener("drop", (e) => {
      const file = e.dataTransfer?.files?.[0];
      if (file) {
        const dt = new DataTransfer();
        dt.items.add(file);
        fileInput.files = dt.files;
        handleFileSelection(file);
      }
    });
  }

  function bindSubmit() {
    const form = document.getElementById("upload-form");
    const submitBtn = document.getElementById("upload-submit");
    const alertBox = document.getElementById("upload-alert");

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      alertBox.innerHTML = "";
      window.UI.showFormErrors(form, {});

      const title = form.title.value.trim();
      const category = form.category.value;
      const description = form.description.value.trim();

      const errors = {};
      if (!title) errors.title = "Document title is required.";
      if (!category) errors.category = "Please select a category.";
      if (Object.keys(errors).length > 0) {
        window.UI.showFormErrors(form, errors);
        return;
      }

      if (!selectedFile) {
        alertBox.innerHTML = window.UI.renderInlineAlert("Please select a PDF, DOCX, or TXT file to upload.");
        return;
      }

      const formData = new FormData();
      formData.append("title", title);
      formData.append("category", category);
      formData.append("description", description);
      formData.append("file_path", selectedFile);

      window.UI.setButtonLoading(submitBtn, true, "Uploading & indexing...");
      try {
        const res = await window.API.documents.upload(formData);
        const docId = res?.document?.id;

        if (docId && selectedTagIds.size > 0) {
          try {
            await window.API.documents.assignTags(docId, Array.from(selectedTagIds));
          } catch {
            window.UI.toast("Document uploaded, but tags could not be assigned.", "warning");
          }
        }

        window.UI.toast("Document uploaded and indexed successfully.", "success");
        if (docId) {
          window.location.href = `/documents/${docId}/`;
        } else {
          window.location.href = "/documents/";
        }
      } catch (err) {
        if (err.fieldErrors && Object.keys(err.fieldErrors).length > 0) {
          window.UI.showFormErrors(form, err.fieldErrors);
        }
        alertBox.innerHTML = window.UI.renderInlineAlert(
          err.message || "Upload failed. Please verify the file format and try again."
        );
      } finally {
        window.UI.setButtonLoading(submitBtn, false);
      }
    });
  }

  async function init() {
    const user = await window.Auth.requireAuth();
    if (!user) return;
    bindDropzone();
    bindSubmit();
    await loadCategoriesAndTags();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
