/**
 * Chuyển chuỗi tiếng Việt (có dấu hoặc không dấu) thành slug chuẩn URL ASCII.
 */
export function slugifyVietnamese(input: string): string {
  return input
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Chuẩn hóa chuỗi dùng để tìm kiếm không phân biệt dấu và hoa thường.
 */
export function normalizeSearchText(input: string): string {
  return input
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Chuẩn hóa tên tag để gộp các tag chỉ khác chữ hoa, chữ thường hoặc khoảng trắng.
 */
export function normalizeTagKey(tag: string): string {
  return tag.trim().replace(/\s+/g, ' ').toLocaleLowerCase('vi');
}

/**
 * Thu gọn khoảng trắng thừa trong tên hiển thị tag.
 */
export function cleanTagLabel(tag: string): string {
  return tag.trim().replace(/\s+/g, ' ');
}

/**
 * Tạo tên hiển thị mặc định từ tên thư mục khi thiếu _category.yml.
 */
export function formatFolderName(folderSlug: string): string {
  return folderSlug
    .split(/[-_]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}
