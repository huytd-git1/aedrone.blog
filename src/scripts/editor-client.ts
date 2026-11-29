import JSZip from 'jszip';
import katex from 'katex';
import { marked } from 'marked';
import {
  deduplicateImageFilename,
  findMissingRelativeImages,
  mergeEditorTags,
  parseMarkdownWithFrontmatter,
  serializeCategoryYml,
  serializePostMarkdown,
  type NewCategoryInput,
} from '../lib/editor-helpers';
import { normalizeTagKey, slugifyVietnamese } from '../lib/slug';

interface BootstrapCategory {
  slug: string;
  path: string;
  segments: string[];
  name: string;
  description: string;
  order: number;
  children: BootstrapCategory[];
  isNew?: boolean;
  newMeta?: NewCategoryInput;
}

interface BootstrapData {
  categories: BootstrapCategory[];
  existingTags: string[];
  existingSlugs: string[];
}

interface AttachedImage {
  filename: string;
  originalName: string;
  file: File;
  objectUrl: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Render Markdown + công thức LaTeX + ảnh blob cục bộ cho khung xem trước.
 */
function renderPreviewHtml(
  markdown: string,
  attachedImages: Map<string, AttachedImage>
): string {
  const mathTokens: Array<{ id: string; html: string }> = [];
  const codeBlocks: string[] = [];

  // Tạm tách code block và inline code để không đụng công thức bên trong code
  let working = markdown.replace(/```[\s\S]*?```/g, (block) => {
    const idx = codeBlocks.length;
    codeBlocks.push(block);
    return `@@CODEBLOCK_${idx}@@`;
  });

  working = working.replace(/`[^`\n]+`/g, (inline) => {
    const idx = codeBlocks.length;
    codeBlocks.push(inline);
    return `@@CODEBLOCK_${idx}@@`;
  });

  // Thay công thức block $$...$$
  working = working.replace(/\$\$([\s\S]+?)\$\$/g, (_, tex: string) => {
    const id = `@@MATHTOKEN_${mathTokens.length}@@`;
    try {
      const html = katex.renderToString(tex.trim(), {
        displayMode: true,
        throwOnError: false,
      });
      mathTokens.push({ id, html });
    } catch {
      mathTokens.push({ id, html: `<pre>${escapeHtml(tex)}</pre>` });
    }
    return id;
  });

  // Thay công thức inline $...$
  working = working.replace(
    /(?<!\\)\$([^\n$]+?)(?<!\\)\$/g,
    (_, tex: string) => {
      const id = `@@MATHTOKEN_${mathTokens.length}@@`;
      try {
        const html = katex.renderToString(tex.trim(), {
          displayMode: false,
          throwOnError: false,
        });
        mathTokens.push({ id, html });
      } catch {
        mathTokens.push({ id, html: `<code>${escapeHtml(tex)}</code>` });
      }
      return id;
    }
  );

  // Khôi phục code blocks trước khi marked parse
  working = working.replace(/@@CODEBLOCK_(\d+)@@/g, (_, idxStr: string) => {
    return codeBlocks[Number(idxStr)] ?? '';
  });

  let html = marked.parse(working, { gfm: true, breaks: false }) as string;

  // Khôi phục math HTML
  for (const token of mathTokens) {
    html = html.replaceAll(token.id, token.html);
  }

  // Ánh xạ ./images/... sang Blob URL trong trình duyệt
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('img').forEach((img) => {
    const src = img.getAttribute('src') || '';
    const cleaned = src.replace(/^\.\//, '');
    if (cleaned.startsWith('images/')) {
      const filename = cleaned.slice('images/'.length);
      const attached = attachedImages.get(filename);
      if (attached) {
        img.setAttribute('src', attached.objectUrl);
      } else {
        img.setAttribute('data-missing', 'true');
        img.setAttribute(
          'alt',
          `${img.getAttribute('alt') || filename} (thiếu tệp ảnh)`
        );
      }
    }
  });

  return doc.body.innerHTML;
}

export function initBlogEditor(): void {
  const bootstrapEl = document.getElementById('editor-bootstrap');
  if (!bootstrapEl) return;

  const bootstrap: BootstrapData = JSON.parse(bootstrapEl.textContent || '{}');
  const existingSlugsLower = new Set(
    (bootstrap.existingSlugs || []).map((s) => s.toLowerCase())
  );

  // State
  const categories: BootstrapCategory[] = structuredClone(
    bootstrap.categories || []
  );
  const newCategoriesMap = new Map<string, NewCategoryInput>();
  let selectedCategoryPath = categories[0]?.path ?? '';
  let postTags: string[] = [];
  let slugManuallyEdited = false;
  const attachedImages = new Map<string, AttachedImage>();

  // DOM refs
  const mdUploadInput = document.getElementById(
    'md-upload-input'
  ) as HTMLInputElement;
  const titleInput = document.getElementById('post-title') as HTMLInputElement;
  const slugInput = document.getElementById('post-slug') as HTMLInputElement;
  const slugResetBtn = document.getElementById(
    'slug-reset-btn'
  ) as HTMLButtonElement;
  const slugWarningEl = document.getElementById(
    'slug-warning'
  ) as HTMLDivElement;
  const descInput = document.getElementById(
    'post-desc'
  ) as HTMLTextAreaElement;
  const dateInput = document.getElementById('post-date') as HTMLInputElement;
  const updatedDateInput = document.getElementById(
    'post-updated-date'
  ) as HTMLInputElement;
  const draftCheckbox = document.getElementById(
    'post-draft'
  ) as HTMLInputElement;

  const categoryTreeEl = document.getElementById(
    'editor-category-tree'
  ) as HTMLDivElement;
  const newCatParentLabel = document.getElementById(
    'new-cat-parent-label'
  ) as HTMLSpanElement;
  const newCatParentSelect = document.getElementById(
    'new-cat-parent'
  ) as HTMLSelectElement;
  const newCatNameInput = document.getElementById(
    'new-cat-name'
  ) as HTMLInputElement;
  const newCatSlugInput = document.getElementById(
    'new-cat-slug'
  ) as HTMLInputElement;
  const newCatDescInput = document.getElementById(
    'new-cat-desc'
  ) as HTMLInputElement;
  const newCatOrderInput = document.getElementById(
    'new-cat-order'
  ) as HTMLInputElement;
  const addNewCatBtn = document.getElementById(
    'add-new-cat-btn'
  ) as HTMLButtonElement;
  const newCatMsgEl = document.getElementById('new-cat-msg') as HTMLDivElement;

  const selectedTagsEl = document.getElementById(
    'selected-tags'
  ) as HTMLDivElement;
  const tagInput = document.getElementById('tag-input') as HTMLInputElement;
  const addTagBtn = document.getElementById('add-tag-btn') as HTMLButtonElement;
  const suggestedTagsEl = document.getElementById(
    'suggested-tags'
  ) as HTMLDivElement;

  const dropzoneEl = document.getElementById(
    'image-dropzone'
  ) as HTMLDivElement;
  const imageUploadInput = document.getElementById(
    'image-upload-input'
  ) as HTMLInputElement;
  const attachedImagesEl = document.getElementById(
    'attached-images-list'
  ) as HTMLDivElement;
  const coverInput = document.getElementById('post-cover') as HTMLInputElement;
  const coverAltInput = document.getElementById(
    'post-cover-alt'
  ) as HTMLInputElement;
  const missingImagesAlert = document.getElementById(
    'missing-images-alert'
  ) as HTMLDivElement;

  const bodyTextarea = document.getElementById(
    'post-body'
  ) as HTMLTextAreaElement;
  const parseFrontmatterBtn = document.getElementById(
    'parse-frontmatter-btn'
  ) as HTMLButtonElement;
  const previewEl = document.getElementById('live-preview') as HTMLDivElement;
  const targetFilesListEl = document.getElementById(
    'target-files-list'
  ) as HTMLUListElement;
  const targetPathSummaryEl = document.getElementById(
    'target-path-summary'
  ) as HTMLDivElement;
  const exportZipBtn = document.getElementById(
    'export-zip-btn'
  ) as HTMLButtonElement;
  const exportStatusEl = document.getElementById(
    'export-status'
  ) as HTMLDivElement;

  // Mặc định ngày hôm nay
  if (!dateInput.value) {
    dateInput.value = new Date().toISOString().slice(0, 10);
  }

  let newCatSlugEdited = false;

  function findCategoryByPath(
    list: BootstrapCategory[],
    targetPath: string
  ): BootstrapCategory | null {
    for (const item of list) {
      if (item.path === targetPath) return item;
      const found = findCategoryByPath(item.children, targetPath);
      if (found) return found;
    }
    return null;
  }

  function flattenCategories(
    list: BootstrapCategory[],
    depth = 0
  ): Array<{ item: BootstrapCategory; depth: number }> {
    const out: Array<{ item: BootstrapCategory; depth: number }> = [];
    for (const item of list) {
      out.push({ item, depth });
      out.push(...flattenCategories(item.children, depth + 1));
    }
    return out;
  }

  function renderCategoryParentOptions(): void {
    const currentVal = newCatParentSelect.value;
    const flat = flattenCategories(categories);
    newCatParentSelect.innerHTML =
      '<option value="">(Cấp gốc — src/content/blog/)</option>' +
      flat
        .map(({ item, depth }) => {
          const indent = '— '.repeat(depth);
          return `<option value="${escapeHtml(item.path)}">${escapeHtml(
            `${indent}${item.name} (${item.path})`
          )}</option>`;
        })
        .join('');

    if (
      currentVal &&
      (currentVal === '' || findCategoryByPath(categories, currentVal))
    ) {
      newCatParentSelect.value = currentVal;
    } else if (selectedCategoryPath) {
      newCatParentSelect.value = selectedCategoryPath;
    }
  }

  function renderCategoryTree(): void {
    const renderNodes = (nodes: BootstrapCategory[]): string => {
      if (nodes.length === 0) return '';
      return `<ul class="editor-tree-list">${nodes
        .map((node) => {
          const checked = node.path === selectedCategoryPath;
          const badge = node.isNew
            ? '<span class="badge badge-draft">Nhánh mới</span>'
            : '';
          return `
            <li>
              <label class="editor-tree-item ${checked ? 'selected' : ''}">
                <input type="radio" name="editor-category" value="${escapeHtml(
                  node.path
                )}" ${checked ? 'checked' : ''} />
                <span>${escapeHtml(node.name)}</span>
                <code style="font-size: 0.78rem; color: var(--text-muted);">${escapeHtml(
                  node.slug
                )}</code>
                ${badge}
              </label>
              ${renderNodes(node.children)}
            </li>
          `;
        })
        .join('')}</ul>`;
    };

    categoryTreeEl.innerHTML =
      categories.length > 0
        ? renderNodes(categories)
        : '<p style="margin: 0; font-size: 0.9rem; color: var(--text-muted);">Chưa có chủ đề nào. Hãy tạo chủ đề mới bên dưới.</p>';

    categoryTreeEl
      .querySelectorAll('input[name="editor-category"]')
      .forEach((radio) => {
        radio.addEventListener('change', (e) => {
          const target = e.target as HTMLInputElement;
          selectedCategoryPath = target.value;
          newCatParentSelect.value = selectedCategoryPath;
          renderCategoryTree();
          updateAllDerivedViews();
        });
      });

    renderCategoryParentOptions();
    const selectedNode = findCategoryByPath(categories, selectedCategoryPath);
    newCatParentLabel.textContent = selectedNode
      ? `${selectedNode.name} (${selectedNode.path})`
      : 'Cấp gốc';
  }

  function renderTags(): void {
    postTags = mergeEditorTags(postTags);
    selectedTagsEl.innerHTML =
      postTags.length > 0
        ? postTags
            .map(
              (tag) => `
          <span class="tag-pill">
            #${escapeHtml(tag)}
            <button type="button" class="tag-remove-btn" data-remove-tag="${escapeHtml(
              tag
            )}" aria-label="Xóa tag ${escapeHtml(tag)}">×</button>
          </span>
        `
            )
            .join('')
        : '<span style="font-size: 0.85rem; color: var(--text-muted);">Chưa gắn tag nào.</span>';

    selectedTagsEl.querySelectorAll('[data-remove-tag]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = (btn as HTMLElement).dataset.removeTag || '';
        const key = normalizeTagKey(val);
        postTags = postTags.filter((t) => normalizeTagKey(t) !== key);
        renderTags();
        updateAllDerivedViews();
      });
    });

    const selectedKeys = new Set(postTags.map((t) => normalizeTagKey(t)));
    suggestedTagsEl.innerHTML = (bootstrap.existingTags || [])
      .map((tag) => {
        const active = selectedKeys.has(normalizeTagKey(tag));
        return `
          <button type="button" class="tag-pill ${
            active ? 'tag-pill-active' : ''
          }" data-suggest-tag="${escapeHtml(tag)}">
            ${active ? '✓ ' : '+ '}#${escapeHtml(tag)}
          </button>
        `;
      })
      .join('');

    suggestedTagsEl.querySelectorAll('[data-suggest-tag]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tag = (btn as HTMLElement).dataset.suggestTag || '';
        const key = normalizeTagKey(tag);
        if (selectedKeys.has(key)) {
          postTags = postTags.filter((t) => normalizeTagKey(t) !== key);
        } else {
          postTags.push(tag);
        }
        renderTags();
        updateAllDerivedViews();
      });
    });
  }

  function addTagsFromInput(): void {
    const raw = tagInput.value;
    if (!raw.trim()) return;
    const parts = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    for (const part of parts) {
      // Nếu trùng với tag đã gợi ý (khác hoa/thường hoặc khoảng trắng), dùng nhãn gợi ý
      const matchedExisting = (bootstrap.existingTags || []).find(
        (et) => normalizeTagKey(et) === normalizeTagKey(part)
      );
      postTags.push(matchedExisting || part);
    }
    tagInput.value = '';
    renderTags();
    updateAllDerivedViews();
  }

  function insertTextAtCursor(text: string): void {
    const start = bodyTextarea.selectionStart ?? bodyTextarea.value.length;
    const end = bodyTextarea.selectionEnd ?? bodyTextarea.value.length;
    const before = bodyTextarea.value.slice(0, start);
    const after = bodyTextarea.value.slice(end);
    bodyTextarea.value = `${before}${text}${after}`;
    const nextPos = start + text.length;
    bodyTextarea.focus();
    bodyTextarea.setSelectionRange(nextPos, nextPos);
    updateAllDerivedViews();
  }

  function attachImageFiles(
    files: FileList | File[],
    insertAtCursor = false
  ): void {
    const insertedSnippets: string[] = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/') && !/\.(webp|png|jpe?g|gif|svg|avif)$/i.test(file.name)) {
        continue;
      }
      const existingNames = new Set(
        Array.from(attachedImages.keys()).map((k) => k.toLowerCase())
      );
      const uniqueName = deduplicateImageFilename(file.name, existingNames);
      const objectUrl = URL.createObjectURL(file);

      attachedImages.set(uniqueName, {
        filename: uniqueName,
        originalName: file.name,
        file,
        objectUrl,
      });

      if (insertAtCursor) {
        const alt =
          file.name
            .replace(/\.[^.]+$/, '')
            .replace(/[-_]+/g, ' ')
            .trim() || 'Mô tả ảnh';
        insertedSnippets.push(`![${alt}](./images/${uniqueName})`);
      }
    }

    if (insertAtCursor && insertedSnippets.length > 0) {
      insertTextAtCursor(`\n${insertedSnippets.join('\n')}\n`);
    }

    renderAttachedImages();
    updateAllDerivedViews();
  }

  function renderAttachedImages(): void {
    const entries = Array.from(attachedImages.values());
    if (entries.length === 0) {
      attachedImagesEl.innerHTML =
        '<p style="margin: 0; font-size: 0.85rem; color: var(--text-muted);">Chưa có ảnh nào được đính kèm.</p>';
      return;
    }

    attachedImagesEl.innerHTML = entries
      .map((item) => {
        const isCover = coverInput.value.trim() === `./images/${item.filename}`;
        const renamedNote =
          item.originalName !== item.filename
            ? `<div style="font-size: 0.75rem; color: var(--warn-text);">Đổi tên từ "${escapeHtml(
                item.originalName
              )}" để tránh trùng</div>`
            : '';
        return `
          <div class="attached-image-card">
            <img src="${item.objectUrl}" alt="${escapeHtml(
          item.filename
        )}" class="attached-image-thumb" />
            <div style="flex: 1; min-width: 0;">
              <div style="font-weight: 600; font-size: 0.86rem; word-break: break-all;">
                ./images/${escapeHtml(item.filename)}
              </div>
              ${renamedNote}
              <div style="display: flex; flex-wrap: wrap; gap: 0.35rem; margin-top: 0.4rem;">
                <button type="button" class="btn btn-sm" data-insert-img="${escapeHtml(
                  item.filename
                )}">Chèn vào con trỏ</button>
                <button type="button" class="btn btn-sm ${
                  isCover ? 'btn-primary' : ''
                }" data-cover-img="${escapeHtml(item.filename)}">${
          isCover ? 'Đang là ảnh bìa' : 'Đặt ảnh bìa'
        }</button>
                <button type="button" class="btn btn-sm" data-remove-img="${escapeHtml(
                  item.filename
                )}">Xóa</button>
              </div>
            </div>
          </div>
        `;
      })
      .join('');

    attachedImagesEl.querySelectorAll('[data-insert-img]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const filename = (btn as HTMLElement).dataset.insertImg || '';
        insertTextAtCursor(`![Mô tả ảnh](./images/${filename})`);
      });
    });

    attachedImagesEl.querySelectorAll('[data-cover-img]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const filename = (btn as HTMLElement).dataset.coverImg || '';
        coverInput.value = `./images/${filename}`;
        renderAttachedImages();
        updateAllDerivedViews();
      });
    });

    attachedImagesEl.querySelectorAll('[data-remove-img]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const filename = (btn as HTMLElement).dataset.removeImg || '';
        const item = attachedImages.get(filename);
        if (item) {
          URL.revokeObjectURL(item.objectUrl);
          attachedImages.delete(filename);
        }
        if (coverInput.value.trim() === `./images/${filename}`) {
          coverInput.value = '';
        }
        renderAttachedImages();
        updateAllDerivedViews();
      });
    });
  }

  function applyParsedMarkdown(raw: string): boolean {
    const parsed = parseMarkdownWithFrontmatter(raw);
    if (!parsed.hasFrontmatter) {
      return false;
    }

    if (parsed.title) titleInput.value = parsed.title;
    if (parsed.slug) {
      slugInput.value = parsed.slug;
      slugManuallyEdited = true;
    } else if (parsed.title) {
      slugInput.value = slugifyVietnamese(parsed.title);
    }
    if (parsed.description !== undefined) descInput.value = parsed.description;
    if (parsed.date) dateInput.value = parsed.date;
    if (parsed.updatedDate !== undefined) {
      updatedDateInput.value = parsed.updatedDate;
    }
    if (parsed.tags) {
      postTags = parsed.tags;
      renderTags();
    }
    if (parsed.cover !== undefined) coverInput.value = parsed.cover;
    if (parsed.coverAlt !== undefined) coverAltInput.value = parsed.coverAlt;
    if (parsed.draft !== undefined) draftCheckbox.checked = parsed.draft;

    bodyTextarea.value = parsed.body;
    renderAttachedImages();
    updateAllDerivedViews();
    return true;
  }

  function collectNewCategoriesForPath(catPath: string): NewCategoryInput[] {
    if (!catPath) return [];
    const segs = catPath.split('/').filter(Boolean);
    const result: NewCategoryInput[] = [];
    for (let i = 0; i < segs.length; i++) {
      const prefix = segs.slice(0, i + 1).join('/');
      const newMeta = newCategoriesMap.get(prefix);
      if (newMeta) {
        result.push(newMeta);
      }
    }
    return result;
  }

  function updateAllDerivedViews(): void {
    const title = titleInput.value.trim();
    const slug = slugInput.value.trim() || slugifyVietnamese(title) || 'bai-viet-moi';

    // Cảnh báo trùng slug
    if (slugInput.value.trim() && existingSlugsLower.has(slugInput.value.trim().toLowerCase())) {
      slugWarningEl.hidden = false;
      slugWarningEl.textContent = `Cảnh báo: Slug "${slugInput.value.trim()}" đã tồn tại trong thư viện. Hãy đổi slug khác để tránh lỗi trùng khi build.`;
    } else {
      slugWarningEl.hidden = true;
      slugWarningEl.textContent = '';
    }

    // Kiểm tra ảnh tương đối còn thiếu
    const attachedNames = new Set(attachedImages.keys());
    const { missing } = findMissingRelativeImages(
      bodyTextarea.value,
      coverInput.value,
      attachedNames
    );

    if (missing.length > 0) {
      missingImagesAlert.hidden = false;
      missingImagesAlert.innerHTML =
        `<strong>Thiếu tệp ảnh tương đối (${missing.length}):</strong> ` +
        missing.map((m) => `<code>${escapeHtml(m)}</code>`).join(', ') +
        '. Hãy kéo thả các ảnh này vào khung ảnh bên trên.';
    } else {
      missingImagesAlert.hidden = true;
      missingImagesAlert.innerHTML = '';
    }

    // Cập nhật đường dẫn đích đầy đủ
    const baseCategoryPrefix = selectedCategoryPath
      ? `src/content/blog/${selectedCategoryPath}`
      : 'src/content/blog';
    const postDir = `${baseCategoryPrefix}/${slug}`;
    targetPathSummaryEl.textContent = `${postDir}/index.md`;

    const filesToZip: string[] = [];
    const newCats = collectNewCategoriesForPath(selectedCategoryPath);
    for (const nc of newCats) {
      const yml = serializeCategoryYml(nc);
      if (yml) {
        const ncPath = nc.parentPath ? `${nc.parentPath}/${nc.slug}` : nc.slug;
        filesToZip.push(`src/content/blog/${ncPath}/_category.yml`);
      }
    }
    filesToZip.push(`${postDir}/index.md`);
    for (const img of attachedImages.values()) {
      filesToZip.push(`${postDir}/images/${img.filename}`);
    }

    targetFilesListEl.innerHTML = filesToZip
      .map((f) => `<li><code>${escapeHtml(f)}</code></li>`)
      .join('');

    // Cập nhật khung xem trước bài viết
    let coverPreviewHtml = '';
    const coverVal = coverInput.value.trim();
    if (coverVal) {
      let resolvedCover = coverVal;
      const cleaned = coverVal.replace(/^\.\//, '');
      if (cleaned.startsWith('images/')) {
        const fname = cleaned.slice('images/'.length);
        const found = attachedImages.get(fname);
        resolvedCover = found ? found.objectUrl : '';
      }
      if (resolvedCover) {
        coverPreviewHtml = `
          <figure class="article-cover" style="margin-bottom: 1rem;">
            <img src="${escapeHtml(resolvedCover)}" alt="${escapeHtml(
          coverAltInput.value.trim() || title
        )}" />
          </figure>
        `;
      } else {
        coverPreviewHtml = `<div class="alert alert-warn">Ảnh bìa <code>${escapeHtml(
          coverVal
        )}</code> chưa được đính kèm.</div>`;
      }
    }

    const catNode = findCategoryByPath(categories, selectedCategoryPath);
    const breadcrumbLabel = catNode ? catNode.name : 'Chưa chọn chủ đề';
    const tagsHtml = postTags
      .map((t) => `<span class="tag-pill">#${escapeHtml(t)}</span>`)
      .join(' ');
    const renderedBody = renderPreviewHtml(bodyTextarea.value, attachedImages);

    previewEl.innerHTML = `
      <div class="post-meta">
        <span>${escapeHtml(dateInput.value || '')}</span>
        <span>· ${escapeHtml(breadcrumbLabel)}</span>
        ${draftCheckbox.checked ? '<span class="badge badge-draft">Nháp</span>' : ''}
      </div>
      <h1 style="margin: 0.25rem 0 0.6rem; font-size: 1.65rem;">${escapeHtml(
        title || 'Tiêu đề bài viết'
      )}</h1>
      ${
        descInput.value.trim()
          ? `<p style="color: var(--text-muted); margin: 0 0 0.75rem;">${escapeHtml(
              descInput.value.trim()
            )}</p>`
          : ''
      }
      ${tagsHtml ? `<div class="tag-row" style="margin-bottom: 1rem;">${tagsHtml}</div>` : ''}
      ${coverPreviewHtml}
      <div class="prose">${renderedBody}</div>
    `;
  }

  // Event listeners
  titleInput.addEventListener('input', () => {
    if (!slugManuallyEdited) {
      slugInput.value = slugifyVietnamese(titleInput.value);
    }
    updateAllDerivedViews();
  });

  slugInput.addEventListener('input', () => {
    slugManuallyEdited = slugInput.value.trim().length > 0;
    updateAllDerivedViews();
  });

  slugResetBtn.addEventListener('click', () => {
    slugManuallyEdited = false;
    slugInput.value = slugifyVietnamese(titleInput.value);
    updateAllDerivedViews();
  });

  [descInput, dateInput, updatedDateInput, coverInput, coverAltInput, bodyTextarea].forEach(
    (el) => el.addEventListener('input', updateAllDerivedViews)
  );
  draftCheckbox.addEventListener('change', updateAllDerivedViews);

  // Nạp file .md
  mdUploadInput.addEventListener('change', async () => {
    const file = mdUploadInput.files?.[0];
    if (!file) return;
    const text = await file.text();
    const hasFm = applyParsedMarkdown(text);
    if (!hasFm) {
      bodyTextarea.value = text;
      if (!titleInput.value.trim()) {
        const baseName = file.name.replace(/\.(md|markdown)$/i, '');
        titleInput.value = baseName;
        if (!slugManuallyEdited) {
          slugInput.value = slugifyVietnamese(baseName);
        }
      }
      updateAllDerivedViews();
    }
    mdUploadInput.value = '';
  });

  // Dán hoặc phân tích frontmatter trong textarea
  bodyTextarea.addEventListener('paste', () => {
    setTimeout(() => {
      if (bodyTextarea.value.trimStart().startsWith('---\n') || bodyTextarea.value.trimStart().startsWith('---\r\n')) {
        applyParsedMarkdown(bodyTextarea.value);
      }
    }, 0);
  });

  parseFrontmatterBtn.addEventListener('click', () => {
    const ok = applyParsedMarkdown(bodyTextarea.value);
    if (!ok) {
      exportStatusEl.className = 'alert alert-warn';
      exportStatusEl.hidden = false;
      exportStatusEl.textContent =
        'Không tìm thấy khối YAML frontmatter (--- ... ---) ở đầu nội dung.';
    }
  });

  // Thêm chủ đề mới trong cây
  newCatNameInput.addEventListener('input', () => {
    if (!newCatSlugEdited) {
      newCatSlugInput.value = slugifyVietnamese(newCatNameInput.value);
    }
  });

  newCatSlugInput.addEventListener('input', () => {
    newCatSlugEdited = newCatSlugInput.value.trim().length > 0;
  });

  addNewCatBtn.addEventListener('click', () => {
    const parentPath = newCatParentSelect.value.trim();
    const name = newCatNameInput.value.trim();
    const slug = (newCatSlugInput.value.trim() || slugifyVietnamese(name)).replace(
      /^\/+|\/+$/g,
      ''
    );

    if (!slug) {
      newCatMsgEl.className = 'alert alert-danger';
      newCatMsgEl.hidden = false;
      newCatMsgEl.textContent = 'Vui lòng nhập tên hoặc slug cho chủ đề mới.';
      return;
    }

    const fullPath = parentPath ? `${parentPath}/${slug}` : slug;
    if (findCategoryByPath(categories, fullPath)) {
      newCatMsgEl.className = 'alert alert-danger';
      newCatMsgEl.hidden = false;
      newCatMsgEl.textContent = `Chủ đề "${fullPath}" đã tồn tại.`;
      return;
    }

    const orderRaw = newCatOrderInput.value.trim();
    const orderNum = orderRaw ? Number(orderRaw) : undefined;
    const newMeta: NewCategoryInput = {
      parentPath,
      slug,
      name: name || slug,
      description: newCatDescInput.value.trim(),
      order: Number.isFinite(orderNum) ? orderNum : undefined,
    };

    const newNode: BootstrapCategory = {
      slug,
      path: fullPath,
      segments: fullPath.split('/'),
      name: newMeta.name,
      description: newMeta.description,
      order: newMeta.order ?? 9999,
      children: [],
      isNew: true,
      newMeta,
    };

    if (parentPath) {
      const parentNode = findCategoryByPath(categories, parentPath);
      parentNode?.children.push(newNode);
    } else {
      categories.push(newNode);
    }

    newCategoriesMap.set(fullPath, newMeta);
    selectedCategoryPath = fullPath;

    newCatNameInput.value = '';
    newCatSlugInput.value = '';
    newCatDescInput.value = '';
    newCatOrderInput.value = '';
    newCatSlugEdited = false;

    newCatMsgEl.className = 'alert alert-success';
    newCatMsgEl.hidden = false;
    newCatMsgEl.textContent = `Đã thêm nhánh mới "${fullPath}".`;

    renderCategoryTree();
    updateAllDerivedViews();
  });

  // Tag
  addTagBtn.addEventListener('click', addTagsFromInput);
  tagInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addTagsFromInput();
    }
  });

  // Kéo thả & chọn ảnh
  imageUploadInput.addEventListener('change', () => {
    if (imageUploadInput.files) {
      attachImageFiles(imageUploadInput.files, false);
      imageUploadInput.value = '';
    }
  });

  ['dragenter', 'dragover'].forEach((evt) => {
    dropzoneEl.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzoneEl.classList.add('dragover');
    });
  });

  ['dragleave', 'drop'].forEach((evt) => {
    dropzoneEl.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzoneEl.classList.remove('dragover');
    });
  });

  dropzoneEl.addEventListener('drop', (e) => {
    const files = e.dataTransfer?.files;
    if (files && files.length > 0) {
      attachImageFiles(files, false);
    }
  });

  // Kéo thả ảnh trực tiếp vào khung Markdown để chèn tại vị trí con trỏ
  bodyTextarea.addEventListener('dragover', (e) => {
    if (e.dataTransfer?.types.includes('Files')) {
      e.preventDefault();
    }
  });

  bodyTextarea.addEventListener('drop', (e) => {
    const files = e.dataTransfer?.files;
    if (files && files.length > 0) {
      e.preventDefault();
      attachImageFiles(files, true);
    }
  });

  // Xuất gói ZIP
  exportZipBtn.addEventListener('click', async () => {
    const title = titleInput.value.trim();
    const slug = slugInput.value.trim();
    const date = dateInput.value.trim();

    if (!title || !slug || !date) {
      exportStatusEl.className = 'alert alert-danger';
      exportStatusEl.hidden = false;
      exportStatusEl.textContent =
        'Vui lòng điền đầy đủ Tiêu đề, Slug và Ngày đăng trước khi xuất ZIP.';
      return;
    }

    if (!selectedCategoryPath) {
      exportStatusEl.className = 'alert alert-danger';
      exportStatusEl.hidden = false;
      exportStatusEl.textContent =
        'Vui lòng chọn một chủ đề trong cây hoặc tạo chủ đề mới trước khi xuất.';
      return;
    }

    if (existingSlugsLower.has(slug.toLowerCase())) {
      exportStatusEl.className = 'alert alert-danger';
      exportStatusEl.hidden = false;
      exportStatusEl.textContent = `Slug "${slug}" bị trùng với bài viết đã có. Hãy sửa slug trước khi xuất.`;
      return;
    }

    const zip = new JSZip();
    const postDir = `src/content/blog/${selectedCategoryPath}/${slug}`;

    // Đóng gói _category.yml cho các nhánh mới nếu có metadata
    const newCats = collectNewCategoriesForPath(selectedCategoryPath);
    for (const nc of newCats) {
      const yml = serializeCategoryYml(nc);
      if (yml) {
        const ncPath = nc.parentPath ? `${nc.parentPath}/${nc.slug}` : nc.slug;
        zip.file(`src/content/blog/${ncPath}/_category.yml`, yml);
      }
    }

    // Đóng gói index.md
    const markdownOutput = serializePostMarkdown(
      {
        title,
        slug,
        description: descInput.value,
        date,
        updatedDate: updatedDateInput.value.trim() || undefined,
        tags: mergeEditorTags(postTags),
        cover: coverInput.value.trim() || undefined,
        coverAlt: coverAltInput.value.trim() || undefined,
        draft: draftCheckbox.checked,
      },
      bodyTextarea.value
    );
    zip.file(`${postDir}/index.md`, markdownOutput);

    // Đóng gói ảnh
    for (const img of attachedImages.values()) {
      const buf = await img.file.arrayBuffer();
      zip.file(`${postDir}/images/${img.filename}`, buf);
    }

    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${slug}.zip`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    exportStatusEl.className = 'alert alert-success';
    exportStatusEl.hidden = false;
    exportStatusEl.innerHTML = `Đã tạo gói <code>${escapeHtml(
      slug
    )}.zip</code>! Giải nén tệp này từ <strong>thư mục gốc của repository</strong>, sau đó chạy <code>git add . && git commit && git push</code> để xuất bản.`;
  });

  // Render khởi tạo
  renderCategoryTree();
  renderTags();
  renderAttachedImages();
  updateAllDerivedViews();
}
