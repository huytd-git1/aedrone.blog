# Sổ Tay Ghi Chép — Blog cá nhân với Astro & TypeScript

Blog hoạt động như một thư viện ghi chép cá nhân, tổ chức nội dung theo **cây chủ đề nhiều cấp** dựa trực tiếp trên cấu trúc thư mục và **hệ thống tag** xuyên nhánh, triển khai tĩnh trên GitHub Pages.

## Tính năng chính

- **Cây chủ đề từ thư mục**: Mọi thư mục chứa `index.md` trong `src/content/blog/` là một bài viết; các thư mục tổ tiên tự động tạo cây chủ đề, trang tổng quan `/chu-de/.../`, breadcrumb và số đếm bài đã xuất bản (tính cả cấp con).
- **Tùy biến tên & thứ tự bằng `_category.yml`**: Đặt tên tiếng Việt, mô tả và thứ tự hiển thị. Khi thiếu tệp này, hệ thống tự tạo tên từ tên thư mục.
- **Ẩn nhánh nháp trong bản build công khai**: Bài có `draft: true` và các nhánh chỉ chứa bài nháp không xuất hiện sau khi `npm run build`.
- **URL bài viết ổn định (`/bai-viet/<slug>/`)**: Slug lưu trong frontmatter nên khi di chuyển bài sang nhánh khác, URL bài viết không đổi. Hệ thống tự báo lỗi build kèm đường dẫn cả hai bài nếu trùng slug.
- **Tag tiếng Việt chuẩn hóa**: Giữ nguyên tên hiển thị tiếng Việt, tự động gộp các tag chỉ khác chữ hoa, chữ thường hoặc khoảng trắng, chuẩn hóa URL dạng `/tag/<slug>/`.
- **Markdown nâng cao**: Hỗ trợ mục lục tự động (TOC), bảng (GFM), tô màu cú pháp code (Shiki), công thức LaTeX (`$...$`, `$$...$$` với KaTeX), ảnh cục bộ trong `images/` và ảnh URL HTTPS.
- **Tìm kiếm tĩnh**: Tìm nhanh theo tiêu đề, mô tả, tên chủ đề và tag (hỗ trợ gõ tiếng Việt có dấu hoặc không dấu).
- **Trình soạn bài cục bộ (`/editor/`)**: Chỉ khả dụng khi chạy `npm run dev`, hỗ trợ nạp/dán Markdown có frontmatter, chọn hoặc tạo nhánh chủ đề mới, gợi ý tag, kéo thả nhiều ảnh, xem trước trực tiếp và xuất gói `.zip` giải nén thẳng từ thư mục gốc repository.

---

## Cài đặt và chạy cục bộ

```bash
npm install
npm run dev
```

- Trang chủ: `http://localhost:4321/`
- Thư viện cây chủ đề: `http://localhost:4321/thu-vien/`
- Trình soạn bài (chỉ có trong dev): `http://localhost:4321/editor/`

Kiểm tra kiểu TypeScript và build thử cho thư mục con `/ten-repo/`:

```bash
npm run check
npm run build
```

Trên PowerShell, để kiểm tra build dưới đường dẫn con như GitHub Pages (`/ten-repo/`):

```powershell
$env:BASE_PATH="/ten-repo"; npm run build
```

---

## Cấu trúc nội dung

```text
src/content/blog/
  hang-khong-vu-tru/
    _category.yml
    uav/
      _category.yml
      mo-hinh-dong-luc-hoc/
        _category.yml
        quaternion-trong-mo-hinh-uav/
          index.md
          images/
            so-do-he-truc.webp
  lap-trinh/
    _category.yml
    python/
      _category.yml
      ham-va-vong-lap/
        index.md
        images/
          luu-do.png
```

---

## Hướng dẫn thao tác nội dung

### 1. Thêm bài viết mới

#### Cách A — Thêm trực tiếp vào repository

1. Tạo thư mục bài viết bên trong nhánh chủ đề mong muốn, ví dụ:
   `src/content/blog/lap-trinh/python/xu-ly-ngoai-le/`
2. Nếu bài có ảnh đi kèm, tạo thư mục `images/` bên trong thư mục bài viết và đặt các tệp ảnh vào đó.
3. Tạo tệp `index.md` với frontmatter mẫu:

```yaml
---
title: "Xử lý ngoại lệ trong Python"
slug: "xu-ly-ngoai-le-python"
description: "Cách dùng try/except/finally và tự định nghĩa lớp Exception."
date: "2026-11-29"
updatedDate: "2026-11-30"
tags:
  - "Python"
  - "Lập trình sạch"
cover: "./images/so-do-try-except.webp"
coverAlt: "Sơ đồ luồng xử lý ngoại lệ trong Python"
draft: false
---
```

4. Chèn ảnh trong nội dung bằng đường dẫn tương đối `./images/ten-anh.webp` hoặc URL `https://...`:

```markdown
![Sơ đồ luồng](./images/so-do-try-except.webp)
```

5. Commit và push lên nhánh `main` để GitHub Actions tự động xuất bản.

#### Cách B — Dùng trình soạn bài cục bộ tại `/editor/`

1. Chạy `npm run dev` và mở `http://localhost:4321/editor/`.
2. Tải tệp `.md` có sẵn hoặc dán thẳng nội dung Markdown (nếu có YAML frontmatter, biểu mẫu sẽ tự điền các trường tương ứng).
3. Chọn nhánh chủ đề trong cây hoặc bấm **+ Tạo chủ đề mới** để thêm nhánh ở cấp gốc hay dưới một nhánh đang có.
4. Chọn tag gợi ý đã dùng hoặc nhập tag mới; kiểm tra và chỉnh sửa `slug` nếu cần.
5. Kéo thả nhiều ảnh vào khung ảnh (hoặc thả trực tiếp vào khung soạn Markdown để chèn tại vị trí con trỏ), chọn ảnh bìa và xem trước bài viết ngay trong trình duyệt.
6. Kiểm tra danh sách đường dẫn đích và bấm **Tải gói ZIP**.
7. Giải nén tệp `.zip` từ **thư mục gốc của repository** (tệp sẽ tự vào đúng `src/content/blog/...`), sau đó chạy:

```bash
git add .
git commit -m "Thêm bài viết mới"
git push
```

> Trình soạn bài `/editor/` tự động bị loại bỏ khỏi bản build công khai (`npm run build`) và không yêu cầu GitHub token trong trình duyệt.

---

### 2. Tạo nhánh chủ đề mới

Bạn không cần sửa menu hay router:

1. Tạo thư mục mới dưới `src/content/blog/` (có thể nhiều cấp lồng nhau).
2. (Tùy chọn) Tạo tệp `_category.yml` trong thư mục đó để đặt tên tiếng Việt, mô tả và thứ tự hiển thị:

```yaml
name: "Điều khiển phi tuyến"
description: "Bộ điều khiển trượt, backstepping và ổn định Lyapunov."
order: 2
```

- Nếu không có `_category.yml`, tên chủ đề sẽ được tạo tự động từ tên thư mục.
- Nếu nhánh mới chưa có bài nào hoặc chỉ chứa bài `draft: true`, nhánh đó sẽ tự động ẩn trong bản build công khai.

---

### 3. Dùng lại tag

- Khi viết bài mới, bạn có thể dùng lại tên tag đã có (trên `/editor/` có danh sách tag gợi ý bấm chọn nhanh).
- Hệ thống tự động gộp các tag chỉ khác chữ hoa, chữ thường hoặc khoảng trắng dư thừa (ví dụ `"Toán ứng dụng"` và `"  toán   ứng dụng "` được gộp thành một tag duy nhất tại `/tag/toan-ung-dung/`).
- Trang `/tag/<slug>/` tập hợp tất cả bài viết mang tag đó từ mọi nhánh chủ đề.

---

### 4. Chuyển bài viết sang chủ đề khác

1. Di chuyển **toàn bộ thư mục bài viết** (bao gồm `index.md` và thư mục `images/`) sang thư mục chủ đề đích.
   Ví dụ chuyển:
   `src/content/blog/toan-hoc/dai-so-tuyen-tinh/dinh-thuc-ma-tran/`
   sang:
   `src/content/blog/toan-hoc/ma-tran-nang-cao/dinh-thuc-ma-tran/`
2. **Giữ nguyên giá trị `slug` trong frontmatter** của `index.md`.
3. URL bài viết `/bai-viet/<slug>/` và các ảnh `./images/...` bên trong sẽ giữ nguyên hoạt động bình thường; cây chủ đề, số bài trong từng nhánh và breadcrumb của bài sẽ tự cập nhật ở lần build tiếp theo.

---

## Triển khai lên GitHub Pages

Repository đã cấu hình sẵn workflow tại `.github/workflows/deploy.yml`:

1. Đẩy mã nguồn lên GitHub (nhánh `main`).
2. Vào **Settings → Pages** của repository trên GitHub.
3. Trong mục **Build and deployment → Source**, chọn **GitHub Actions**.
4. Mỗi lần push lên `main`, workflow sẽ tự động lấy `origin` và `base_path` (ví dụ `/ten-repo`), build tĩnh và xuất bản trang web.
