---
title: "Linear Search – Tìm kiếm tuyến tính trong Python"
slug: "truc-quan-hoa-linear-search"
description: "Mô phỏng trực quan từng bước thuật toán tìm kiếm tuyến tính (Linear Search) duyệt danh sách từ trái sang phải cùng phân tích độ phức tạp."
date: "2026-12-11"
tags:
  - "Python"
  - "Vòng lặp"
  - "Tìm kiếm"
  - "Trực quan hóa"
draft: false
---

## Mô phỏng tương tác từng bước

Chạy thử hoặc đi từng bước bên dưới để quan sát cách hàm `linear_search(arr, target)` kiểm tra lần lượt từng phần tử từ chỉ số `0` đến hết danh sách (hỗ trợ danh sách rỗng, phần tử trùng nhau và dữ liệu tùy chỉnh).

<div class="demo-embed">
  <div class="demo-toolbar">
    <strong>Trình trực quan hóa: Linear Search – Tìm kiếm tuyến tính</strong>
    <a href="/demos/linear-search.html" target="_blank" rel="noopener noreferrer" class="btn" style="padding: 0.3rem 0.7rem; font-size: 0.82rem;">Mở toàn màn hình ↗</a>
  </div>
  <iframe
    src="/demos/linear-search.html"
    title="Linear Search – Tìm kiếm tuyến tính"
    class="demo-iframe"
    loading="lazy"
    allowfullscreen
  ></iframe>
</div>

## Cài đặt bằng Python

```python
def linear_search(arr, target):
    for i in range(len(arr)):
        if arr[i] == target:
            return i
    return -1
```

## Kiến thức cần nhớ

- **Không yêu cầu danh sách phải sắp xếp:** Thuật toán kiểm tra tuần tự từng phần tử nên hoạt động đúng với cả danh sách chưa sắp xếp lẫn đã sắp xếp.
- **Trả về vị trí đầu tiên:** Khi gặp `arr[i] == target`, lệnh `return i` kết thúc hàm ngay lập tức, do đó trả về chỉ số xuất hiện đầu tiên nếu có nhiều phần tử trùng nhau.
- **Độ phức tạp:**

| Trường hợp | Độ phức tạp | Mô tả |
| --- | --- | --- |
| Tốt nhất | $O(1)$ | Phần tử cần tìm nằm ở chỉ số `0` hoặc danh sách rỗng. |
| Trung bình | $O(n)$ | Duyệt khoảng $n/2$ phần tử. |
| Xấu nhất | $O(n)$ | Phần tử nằm ở cuối danh sách hoặc không tồn tại (`return -1`). |
| Bộ nhớ phụ | $O(1)$ | Chỉ dùng biến chỉ số `i`, không tạo danh sách mới. |
