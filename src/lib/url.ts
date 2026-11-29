/**
 * Chuẩn hóa base URL từ Astro config (hỗ trợ cả '/' và '/ten-repo/').
 */
export function getBasePath(): string {
  const raw = import.meta.env.BASE_URL || '/';
  return raw.endsWith('/') ? raw : `${raw}/`;
}

/**
 * Gắn base path vào đường dẫn nội bộ để hoạt động đúng khi deploy dưới /ten-repo/.
 */
export function withBase(path: string): string {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  const base = getBasePath();
  const clean = path.replace(/^\/+/, '');
  if (!clean) {
    return base;
  }
  return `${base}${clean}`;
}

export function postUrl(slug: string): string {
  return withBase(`bai-viet/${slug}/`);
}

export function categoryUrl(segments: string[]): string {
  if (segments.length === 0) {
    return withBase('thu-vien/');
  }
  return withBase(`chu-de/${segments.join('/')}/`);
}

export function tagUrl(slug: string): string {
  return withBase(`tag/${slug}/`);
}

export function libraryUrl(): string {
  return withBase('thu-vien/');
}
