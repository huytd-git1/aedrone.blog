import fs from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';
import { getCollection, type CollectionEntry } from 'astro:content';
import {
  cleanTagLabel,
  formatFolderName,
  normalizeTagKey,
  slugifyVietnamese,
} from './slug';
import { categoryUrl, postUrl, tagUrl } from './url';

export interface CategoryMeta {
  name: string;
  description: string;
  order: number;
}

export interface TagRef {
  name: string;
  slug: string;
  url: string;
}

export interface CategoryBreadcrumbItem {
  slug: string;
  path: string;
  segments: string[];
  name: string;
  url: string;
}

export interface BlogPost {
  entry: CollectionEntry<'blog'>;
  id: string;
  filePath: string;
  slug: string;
  url: string;
  title: string;
  description: string;
  date: Date;
  updatedDate?: Date;
  draft: boolean;
  cover?: CollectionEntry<'blog'>['data']['cover'];
  coverAlt: string;
  categorySegments: string[];
  categoryPath: string;
  breadcrumbs: CategoryBreadcrumbItem[];
  tags: TagRef[];
}

export interface CategoryNode {
  slug: string;
  path: string;
  segments: string[];
  name: string;
  description: string;
  order: number;
  url: string;
  directPosts: BlogPost[];
  children: CategoryNode[];
  /** Số bài đã xuất bản trong nhánh hiện tại và toàn bộ nhánh con */
  totalCount: number;
  /** Tổng số bài đang hiển thị (bằng totalCount ở bản build công khai) */
  visibleCount: number;
}

export interface TagSummary {
  name: string;
  slug: string;
  url: string;
  posts: BlogPost[];
  count: number;
}

export interface BlogData {
  posts: BlogPost[];
  allSlugs: string[];
  tree: CategoryNode[];
  categoryMap: Map<string, CategoryNode>;
  tags: TagSummary[];
  tagMap: Map<string, TagSummary>;
}

export interface EditorCategoryItem {
  slug: string;
  path: string;
  segments: string[];
  name: string;
  description: string;
  order: number;
  children: EditorCategoryItem[];
}

const BLOG_ROOT = path.resolve(process.cwd(), 'src/content/blog');
const DEFAULT_ORDER = 9999;

let cachedBlogData: BlogData | null = null;
let cachedMode: boolean | null = null;

function readCategoryMeta(segments: string[]): CategoryMeta {
  const folderSlug = segments[segments.length - 1] ?? '';
  const fallbackName = formatFolderName(folderSlug);
  const ymlPath = path.join(BLOG_ROOT, ...segments, '_category.yml');

  if (!fs.existsSync(ymlPath)) {
    return {
      name: fallbackName,
      description: '',
      order: DEFAULT_ORDER,
    };
  }

  try {
    const raw = fs.readFileSync(ymlPath, 'utf-8');
    const parsed = yaml.load(raw);
    if (!parsed || typeof parsed !== 'object') {
      return {
        name: fallbackName,
        description: '',
        order: DEFAULT_ORDER,
      };
    }

    const record = parsed as Record<string, unknown>;
    const rawName =
      typeof record.name === 'string'
        ? record.name.trim()
        : typeof record.title === 'string'
          ? record.title.trim()
          : '';
    const rawDesc =
      typeof record.description === 'string' ? record.description.trim() : '';
    const rawOrder =
      typeof record.order === 'number' && Number.isFinite(record.order)
        ? record.order
        : DEFAULT_ORDER;

    return {
      name: rawName || fallbackName,
      description: rawDesc,
      order: rawOrder,
    };
  } catch (err) {
    throw new Error(
      `Không thể đọc tệp _category.yml tại "${ymlPath}": ${
        err instanceof Error ? err.message : String(err)
      }`
    );
  }
}

/**
 * Chọn tên hiển thị ưu tiên cho nhóm tag trùng nhau khi khác hoa/thường hoặc khoảng trắng.
 */
function pickBetterTagLabel(current: string, candidate: string): string {
  const countUpper = (s: string) =>
    Array.from(s).filter((ch) => ch !== ch.toLowerCase() && ch === ch.toUpperCase())
      .length;
  return countUpper(candidate) > countUpper(current) ? candidate : current;
}

function getEntryFilePath(entry: CollectionEntry<'blog'>): string {
  if (entry.filePath) {
    return entry.filePath.replace(/\\/g, '/');
  }
  const normalizedId = entry.id.replace(/\\/g, '/');
  return `src/content/blog/${normalizedId}/index.md`;
}

function sortPostsNewestFirst(posts: BlogPost[]): BlogPost[] {
  return [...posts].sort((a, b) => {
    const diff = b.date.getTime() - a.date.getTime();
    if (diff !== 0) return diff;
    return a.title.localeCompare(b.title, 'vi');
  });
}

function sortCategories(nodes: CategoryNode[]): CategoryNode[] {
  return [...nodes].sort((a, b) => {
    if (a.order !== b.order) return a.order - b.order;
    return a.name.localeCompare(b.name, 'vi');
  });
}

/**
 * Tải toàn bộ bài viết, kiểm tra trùng slug, dựng cây chủ đề và tổng hợp tag.
 */
export async function getBlogData(): Promise<BlogData> {
  const isProd = import.meta.env.PROD;
  if (isProd && cachedBlogData && cachedMode === isProd) {
    return cachedBlogData;
  }

  const rawEntries = await getCollection('blog');

  // 1. Kiểm tra trùng slug trên toàn bộ bài viết (bao gồm cả nháp)
  const slugSeen = new Map<string, CollectionEntry<'blog'>>();
  const allSlugs: string[] = [];

  for (const entry of rawEntries) {
    const rawSlug = entry.data.slug.trim();
    const slugKey = rawSlug.toLowerCase();
    const existing = slugSeen.get(slugKey);
    if (existing) {
      const pathA = getEntryFilePath(existing);
      const pathB = getEntryFilePath(entry);
      throw new Error(
        `[LỖI TRÙNG SLUG] Slug "${rawSlug}" bị trùng giữa hai bài viết:\n` +
          `  - ${pathA}\n` +
          `  - ${pathB}\n` +
          `Vui lòng đặt lại trường "slug" duy nhất trong frontmatter.`
      );
    }
    slugSeen.set(slugKey, entry);
    allSlugs.push(rawSlug);
  }

  // 2. Lọc bài nháp trong bản build công khai
  const visibleEntries = isProd
    ? rawEntries.filter((entry) => !entry.data.draft)
    : rawEntries;

  // 3. Gộp và chuẩn hóa tag trên các bài viết hiển thị
  const tagKeyToLabel = new Map<string, string>();
  for (const entry of visibleEntries) {
    for (const rawTag of entry.data.tags ?? []) {
      const cleaned = cleanTagLabel(rawTag);
      if (!cleaned) continue;
      const key = normalizeTagKey(cleaned);
      const existingLabel = tagKeyToLabel.get(key);
      tagKeyToLabel.set(
        key,
        existingLabel ? pickBetterTagLabel(existingLabel, cleaned) : cleaned
      );
    }
  }

  const tagKeyToSlug = new Map<string, string>();
  const usedTagSlugs = new Set<string>();
  for (const [key, label] of tagKeyToLabel.entries()) {
    let baseSlug = slugifyVietnamese(label) || 'tag';
    let candidate = baseSlug;
    let suffix = 2;
    while (usedTagSlugs.has(candidate)) {
      candidate = `${baseSlug}-${suffix}`;
      suffix += 1;
    }
    usedTagSlugs.add(candidate);
    tagKeyToSlug.set(key, candidate);
  }

  // 4. Đọc metadata cho tất cả thư mục tổ tiên và tạo danh sách BlogPost
  const metaCache = new Map<string, CategoryMeta>();
  const getMeta = (segments: string[]): CategoryMeta => {
    const key = segments.join('/');
    const existing = metaCache.get(key);
    if (existing) return existing;
    const meta = readCategoryMeta(segments);
    metaCache.set(key, meta);
    return meta;
  };

  const posts: BlogPost[] = visibleEntries.map((entry) => {
    const normalizedId = entry.id.replace(/\\/g, '/');
    const idSegments = normalizedId.split('/').filter(Boolean);
    const categorySegments = idSegments.slice(0, -1);
    const categoryPath = categorySegments.join('/');

    const breadcrumbs: CategoryBreadcrumbItem[] = categorySegments.map(
      (seg, idx) => {
        const segs = categorySegments.slice(0, idx + 1);
        const meta = getMeta(segs);
        return {
          slug: seg,
          path: segs.join('/'),
          segments: segs,
          name: meta.name,
          url: categoryUrl(segs),
        };
      }
    );

    const postTagMap = new Map<string, TagRef>();
    for (const rawTag of entry.data.tags ?? []) {
      const cleaned = cleanTagLabel(rawTag);
      if (!cleaned) continue;
      const key = normalizeTagKey(cleaned);
      if (postTagMap.has(key)) continue;
      const name = tagKeyToLabel.get(key) ?? cleaned;
      const tagSlug = tagKeyToSlug.get(key) ?? slugifyVietnamese(name);
      postTagMap.set(key, {
        name,
        slug: tagSlug,
        url: tagUrl(tagSlug),
      });
    }

    const slug = entry.data.slug.trim();
    return {
      entry,
      id: normalizedId,
      filePath: getEntryFilePath(entry),
      slug,
      url: postUrl(slug),
      title: entry.data.title.trim(),
      description: entry.data.description?.trim() ?? '',
      date: entry.data.date,
      updatedDate: entry.data.updatedDate,
      draft: Boolean(entry.data.draft),
      cover: entry.data.cover,
      coverAlt: entry.data.coverAlt?.trim() || entry.data.title.trim(),
      categorySegments,
      categoryPath,
      breadcrumbs,
      tags: Array.from(postTagMap.values()),
    };
  });

  const sortedPosts = sortPostsNewestFirst(posts);

  // 5. Dựng cây chủ đề từ đường dẫn thư mục của các bài viết hiển thị
  const categoryMap = new Map<string, CategoryNode>();
  const roots: CategoryNode[] = [];

  const ensureNode = (segments: string[]): CategoryNode => {
    const nodePath = segments.join('/');
    const existing = categoryMap.get(nodePath);
    if (existing) return existing;

    const meta = getMeta(segments);
    const node: CategoryNode = {
      slug: segments[segments.length - 1] ?? '',
      path: nodePath,
      segments,
      name: meta.name,
      description: meta.description,
      order: meta.order,
      url: categoryUrl(segments),
      directPosts: [],
      children: [],
      totalCount: 0,
      visibleCount: 0,
    };

    categoryMap.set(nodePath, node);

    if (segments.length === 1) {
      roots.push(node);
    } else {
      const parent = ensureNode(segments.slice(0, -1));
      parent.children.push(node);
    }

    return node;
  };

  for (const post of sortedPosts) {
    if (post.categorySegments.length === 0) continue;
    const node = ensureNode(post.categorySegments);
    node.directPosts.push(post);
  }

  const finalizeNode = (node: CategoryNode): CategoryNode => {
    node.directPosts = sortPostsNewestFirst(node.directPosts);
    node.children = sortCategories(node.children.map(finalizeNode));

    const directPublished = node.directPosts.filter((p) => !p.draft).length;
    const childrenPublished = node.children.reduce(
      (sum, child) => sum + child.totalCount,
      0
    );
    node.totalCount = directPublished + childrenPublished;

    const childrenVisible = node.children.reduce(
      (sum, child) => sum + child.visibleCount,
      0
    );
    node.visibleCount = node.directPosts.length + childrenVisible;
    return node;
  };

  const tree = sortCategories(roots.map(finalizeNode));

  // 6. Tổng hợp danh sách tag
  const tagMap = new Map<string, TagSummary>();
  for (const post of sortedPosts) {
    for (const tag of post.tags) {
      const existing = tagMap.get(tag.slug);
      if (existing) {
        existing.posts.push(post);
        existing.count += 1;
      } else {
        tagMap.set(tag.slug, {
          name: tag.name,
          slug: tag.slug,
          url: tag.url,
          posts: [post],
          count: 1,
        });
      }
    }
  }

  const tags = Array.from(tagMap.values()).sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    return a.name.localeCompare(b.name, 'vi');
  });

  cachedBlogData = {
    posts: sortedPosts,
    allSlugs,
    tree,
    categoryMap,
    tags,
    tagMap,
  };
  cachedMode = isProd;
  return cachedBlogData;
}

/**
 * Quét toàn bộ thư mục chủ đề trên đĩa (dùng cho trình soạn bài /editor/ trong dev).
 */
export function scanAllCategoriesForEditor(): EditorCategoryItem[] {
  if (!fs.existsSync(BLOG_ROOT)) {
    return [];
  }

  const walk = (segments: string[]): EditorCategoryItem[] => {
    const dirPath = path.join(BLOG_ROOT, ...segments);
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    const items: EditorCategoryItem[] = [];

    for (const dirent of entries) {
      if (!dirent.isDirectory()) continue;
      if (dirent.name === 'images' || dirent.name.startsWith('.')) continue;

      const childSegments = [...segments, dirent.name];
      const childFullPath = path.join(BLOG_ROOT, ...childSegments);

      // Thư mục chứa index.md là thư mục bài viết, không phải thư mục chủ đề
      if (fs.existsSync(path.join(childFullPath, 'index.md'))) {
        continue;
      }

      const meta = readCategoryMeta(childSegments);
      items.push({
        slug: dirent.name,
        path: childSegments.join('/'),
        segments: childSegments,
        name: meta.name,
        description: meta.description,
        order: meta.order,
        children: walk(childSegments),
      });
    }

    return items.sort((a, b) => {
      if (a.order !== b.order) return a.order - b.order;
      return a.name.localeCompare(b.name, 'vi');
    });
  };

  return walk([]);
}

export function formatVietnameseDate(date: Date): string {
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}
