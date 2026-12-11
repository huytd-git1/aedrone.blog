---
title: "Binary Search – Tìm kiếm nhị phân trong Python"
slug: "truc-quan-hoa-binary-search"
description: "Mô phỏng trực quan từng bước thuật toán tìm kiếm nhị phân (Binary Search) với ba con trỏ left, mid, right và độ phức tạp O(log n)."
date: "2026-12-11"
tags:
  - "Python"
  - "Vòng lặp"
  - "Tìm kiếm"
  - "Trực quan hóa"
draft: false
---

## Mô phỏng tương tác từng bước

Quan sát cách thuật toán dùng ba chỉ số `left`, `mid`, `right` để thu hẹp một nửa khoảng tìm kiếm sau mỗi vòng lặp `while` (hỗ trợ các ví dụ nhanh, sắp xếp danh sách tăng dần và nhập dữ liệu tùy chỉnh).

<div class="demo-embed">
  <div class="demo-toolbar">
    <strong>Trình trực quan hóa: Binary Search – Tìm kiếm nhị phân</strong>
    <a href="/demos/binary-search/index.html" target="_blank" rel="noopener noreferrer" class="btn" style="padding: 0.3rem 0.7rem; font-size: 0.82rem;">Mở toàn màn hình ↗</a>
  </div>
  <iframe
    src="/demos/binary-search/index.html"
    title="Binary Search – Tìm kiếm nhị phân"
    class="demo-iframe"
    loading="lazy"
    allowfullscreen
  ></iframe>
</div>

## Cài đặt bằng Python

```python
def binary_search(arr, target):
    left = 0
    right = len(arr) - 1

    while left <= right:
        mid = (left + right) // 2

        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            left = mid + 1
        else:
            right = mid - 1

    return -1
```

## Kiến thức cần nhớ

- **Điều kiện tiên quyết:** Danh sách `arr` phải được **sắp xếp tăng dần** trước khi tìm kiếm. Nếu danh sách chưa có thứ tự và cần gọi `sorted()` / `sort()`, chi phí sắp xếp là $O(n \log n)$ tách biệt với bước tìm kiếm.
- **Thu hẹp phạm vi:**
  - Nếu `arr[mid] == target`: trả về `mid` ngay lập tức.
  - Nếu `arr[mid] < target`: loại bỏ nửa bên trái bằng `left = mid + 1`.
  - Ngược lại (`arr[mid] > target`): loại bỏ nửa bên phải bằng `right = mid - 1`.
- **Phần tử trùng nhau:** Phiên bản chuẩn trả về vị trí `mid` đầu tiên khớp với `target`, không nhất thiết là chỉ số xuất hiện đầu tiên trong danh sách.
- **Độ phức tạp:**

| Trường hợp | Độ phức tạp | Mô tả |
| --- | --- | --- |
| Tốt nhất | $O(1)$ | Giá trị cần tìm trùng ngay với `arr[mid]` ở lần lặp đầu tiên (hoặc danh sách rỗng). |
| Trung bình | $O(\log n)$ | Mỗi lần so sánh loại đi một nửa số phần tử còn lại. |
| Xấu nhất | $O(\log n)$ | Thu hẹp phạm vi đến phần tử cuối cùng hoặc khi `left > right`. |
| Bộ nhớ phụ (lặp) | $O(1)$ | Chỉ dùng các biến `left`, `mid`, `right`, không tốn ngăn xếp đệ quy. |
