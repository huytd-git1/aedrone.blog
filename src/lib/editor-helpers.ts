import yaml from 'js-yaml';
import { cleanTagLabel, normalizeTagKey, slugifyVietnamese } from './slug';

export interface ParsedPostInput {
  hasFrontmatter: boolean;
  title?: string;
  slug?: string;
  description?: string;
  date?: string;
  updatedDate?: string;
  tags?: string[];
  cover?: string;
  coverAlt?: string;
  draft?: boolean;
  body: string;
}

export interface FrontmatterExportData {
  title: string;
  slug: string;
  description: string;
  date: string;
  updatedDate?: string;
  tags: string[];
  cover?: string;
  coverAlt?: string;
  draft: boolean;
}

export interface NewCategoryInput {
  parentPath: string; // '' nghĩa là cấp gốc
  slug: string;
  name: string;
  description: string;
  order?: number;
}

/**
 * Chuẩn hóa chuỗi ngày về YYYY-MM-DD cho ô <input type="date">.
 */
export function formatDateInputValue(raw: unknown): string {
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    return raw.toISOString().slice(0, 10);
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    const match = trimmed.match(/^(\d{4}-\d{2}-\d{2})/);
    if (match) return match[1];
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString().slice(0, 10);
    }
  }
  return '';
}

/**
 * Phân tích tệp hoặc đoạn Markdown có thể chứa YAML frontmatter.
 */
export function parseMarkdownWithFrontmatter(raw: string): ParsedPostInput {
  const normalized = raw.replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) {
    return {
      hasFrontmatter: false,
      body: normalized,
    };
  }

  const yamlBlock = match[1];
  const body = match[2] ?? '';

  try {
    const data = yaml.load(yamlBlock);
    if (!data || typeof data !== 'object') {
      return { hasFrontmatter: true, body };
    }
    const rec = data as Record<string, unknown>;
    const tags = Array.isArray(rec.tags)
      ? rec.tags
          .map((t) => cleanTagLabel(String(t)))
          .filter(Boolean)
      : undefined;

    return {
      hasFrontmatter: true,
      title: typeof rec.title === 'string' ? rec.title.trim() : undefined,
      slug: typeof rec.slug === 'string' ? rec.slug.trim() : undefined,
      description:
        typeof rec.description === 'string'
          ? rec.description.trim()
          : undefined,
      date: formatDateInputValue(rec.date) || undefined,
      updatedDate: formatDateInputValue(rec.updatedDate) || undefined,
      tags,
      cover: typeof rec.cover === 'string' ? rec.cover.trim() : undefined,
      coverAlt:
        typeof rec.coverAlt === 'string' ? rec.coverAlt.trim() : undefined,
      draft: typeof rec.draft === 'boolean' ? rec.draft : undefined,
      body: body.replace(/^\n+/, ''),
    };
  } catch {
    return {
      hasFrontmatter: false,
      body: normalized,
    };
  }
}

/**
 * Làm sạch tên tệp ảnh và chống trùng tên mà vẫn giữ phần mở rộng.
 */
export function deduplicateImageFilename(
  originalName: string,
  existingNames: Set<string>
): string {
  const dotIndex = originalName.lastIndexOf('.');
  const rawBase =
    dotIndex > 0 ? originalName.slice(0, dotIndex) : originalName;
  const rawExt = dotIndex > 0 ? originalName.slice(dotIndex).toLowerCase() : '';

  const safeBase = /^[a-zA-Z0-9_-]+$/.test(rawBase)
    ? rawBase
    : slugifyVietnamese(rawBase) ||
      rawBase.replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') ||
      'image';
  const safeExt = rawExt.replace(/[^a-z0-9.]/g, '') || '.png';

  let candidate = `${safeBase}${safeExt}`;
  let counter = 2;
  while (existingNames.has(candidate.toLowerCase())) {
    candidate = `${safeBase}-${counter}${safeExt}`;
    counter += 1;
  }
  return candidate;
}

/**
 * Chuẩn hóa đường dẫn ảnh tương đối sang tên tệp trong thư mục images/.
 */
export function extractImageFilenameFromRelativeRef(ref: string): string | null {
  const cleaned = ref.trim().replace(/^<|>$/g, '');
  if (!cleaned) return null;
  if (/^(https?:)?\/\//i.test(cleaned) || cleaned.startsWith('data:') || cleaned.startsWith('#')) {
    return null;
  }
  const withoutQuery = cleaned.split('?')[0].split('#')[0];
  const normalized = withoutQuery.replace(/^\.\//, '');
  if (normalized.startsWith('images/')) {
    return normalized.slice('images/'.length);
  }
  return normalized;
}

/**
 * Kiểm tra các liên kết ảnh tương đối trong Markdown và cover bị thiếu tệp đính kèm.
 */
export function findMissingRelativeImages(
  markdownBody: string,
  cover: string,
  attachedFilenames: Set<string>
): { referenced: string[]; missing: string[] } {
  const refs = new Set<string>();

  // Bỏ qua các khối code fenced để không báo nhầm ví dụ cú pháp
  const stripped = markdownBody
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`[^`\n]+`/g, '');

  const mdImgRegex = /!\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  let match: RegExpExecArray | null;
  while ((match = mdImgRegex.exec(stripped)) !== null) {
    refs.add(match[1]);
  }

  const htmlImgRegex = /<img[^>]+src=["']([^"']+)["'][^>]*>/gi;
  while ((match = htmlImgRegex.exec(stripped)) !== null) {
    refs.add(match[1]);
  }

  if (cover.trim()) {
    refs.add(cover.trim());
  }

  const referenced: string[] = [];
  const missing: string[] = [];

  for (const rawRef of refs) {
    if (
      /^(https?:)?\/\//i.test(rawRef) ||
      rawRef.startsWith('data:') ||
      rawRef.startsWith('/')
    ) {
      continue;
    }
    referenced.push(rawRef);
    const normalized = rawRef.replace(/^\.\//, '');
    if (!normalized.startsWith('images/')) {
      missing.push(rawRef);
      continue;
    }
    const filename = normalized.slice('images/'.length);
    if (!attachedFilenames.has(filename)) {
      missing.push(rawRef);
    }
  }

  return { referenced, missing };
}

/**
 * Gộp danh sách tag, loại bỏ trùng lặp chỉ khác hoa/thường hoặc khoảng trắng.
 */
export function mergeEditorTags(tags: string[]): string[] {
  const seen = new Map<string, string>();
  for (const raw of tags) {
    const cleaned = cleanTagLabel(raw);
    if (!cleaned) continue;
    const key = normalizeTagKey(cleaned);
    if (!seen.has(key)) {
      seen.set(key, cleaned);
    }
  }
  return Array.from(seen.values());
}

/**
 * Tạo nội dung tệp index.md hoàn chỉnh kèm YAML frontmatter.
 */
export function serializePostMarkdown(
  meta: FrontmatterExportData,
  body: string
): string {
  const fm: Record<string, unknown> = {
    title: meta.title,
    slug: meta.slug,
  };

  if (meta.description.trim()) {
    fm.description = meta.description.trim();
  }
  fm.date = meta.date;
  if (meta.updatedDate?.trim()) {
    fm.updatedDate = meta.updatedDate.trim();
  }
  if (meta.tags.length > 0) {
    fm.tags = meta.tags;
  }
  if (meta.cover?.trim()) {
    fm.cover = meta.cover.trim();
  }
  if (meta.coverAlt?.trim()) {
    fm.coverAlt = meta.coverAlt.trim();
  }
  fm.draft = meta.draft;

  const yamlText = yaml.dump(fm, {
    lineWidth: -1,
    noRefs: true,
    quotingType: '"',
  });

  const cleanBody = body.replace(/^\n+/, '').trimEnd();
  return `---\n${yamlText}---\n\n${cleanBody}\n`;
}

/**
 * Tạo nội dung _category.yml nếu người dùng nhập metadata cho nhánh mới.
 */
export function serializeCategoryYml(cat: NewCategoryInput): string | null {
  const hasName = Boolean(cat.name.trim());
  const hasDesc = Boolean(cat.description.trim());
  const hasOrder = typeof cat.order === 'number' && Number.isFinite(cat.order);

  if (!hasName && !hasDesc && !hasOrder) {
    return null;
  }

  const obj: Record<string, unknown> = {};
  if (hasName) obj.name = cat.name.trim();
  if (hasDesc) obj.description = cat.description.trim();
  if (hasOrder) obj.order = cat.order;

  return yaml.dump(obj, {
    lineWidth: -1,
    noRefs: true,
    quotingType: '"',
  });
}
