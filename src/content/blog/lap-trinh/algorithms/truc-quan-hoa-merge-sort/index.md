---
title: "Merge Sort – Sắp xếp trộn trong Python"
slug: "truc-quan-hoa-merge-sort"
description: "Mô phỏng trực quan thuật toán chia để trị Merge Sort: chia đôi danh sách đệ quy, theo dõi ngăn xếp lời gọi và trộn hai danh sách đã sắp xếp."
date: "2026-12-11"
tags:
  - "Python"
  - "Hàm"
  - "Vòng lặp"
  - "Sắp xếp"
  - "Trực quan hóa"
draft: false
---

## Mô phỏng tương tác từng bước

Quan sát cách thuật toán chia để trị (*Divide & Conquer*) tách danh sách thành hai nửa `left` và `right` qua đệ quy, theo dõi ngăn xếp lời gọi (*call stack*) và trộn hai nửa đã sắp xếp bằng hàm `merge(left, right)`.

<div class="demo-embed">
  <div class="demo-toolbar">
    <strong>Trình trực quan hóa: Merge Sort – Sắp xếp trộn</strong>
    <a href="/demos/merge-sort/index.html" target="_blank" rel="noopener noreferrer" class="btn" style="padding: 0.3rem 0.7rem; font-size: 0.82rem;">Mở toàn màn hình ↗</a>
  </div>
  <iframe
    src="/demos/merge-sort/index.html"
    title="Merge Sort – Sắp xếp trộn"
    class="demo-iframe"
    loading="lazy"
    allowfullscreen
  ></iframe>
</div>

## Cài đặt bằng Python

```python
def merge_sort(arr):
    if len(arr) <= 1:
        return arr[:]

    mid = len(arr) // 2
    left = merge_sort(arr[:mid])
    right = merge_sort(arr[mid:])

    return merge(left, right)


def merge(left, right):
    result = []
    i = 0
    j = 0

    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            result.append(left[i])
            i += 1
        else:
            result.append(right[j])
            j += 1

    while i < len(left):
        result.append(left[i])
        i += 1

    while j < len(right):
        result.append(right[j])
        j += 1

    return result
```

## Kiến thức cần nhớ

- **Chia để trị (Divide & Conquer):** Chia danh sách tại chỉ số giữa `mid = len(arr) // 2`, sắp xếp đệ quy từng nửa rồi trộn hai danh sách đã có thứ tự. Phiên bản này trả về danh sách mới (`arr[:]` và `result = []`), không làm thay đổi danh sách gốc.
- **Tính ổn định:** Khi hai phần tử bằng nhau (`left[i] == right[j]`), điều kiện `left[i] <= right[j]` luôn chọn phần tử bên trái đưa vào `result` trước, giúp giữ nguyên thứ tự tương đối ban đầu (ví dụ `[4a, 2, 4b, 1]` → `[1, 2, 4a, 4b]`).
- **Độ phức tạp:**

| Tiêu chí | Độ phức tạp | Mô tả |
| --- | --- | --- |
| Tốt nhất, trung bình, xấu nhất | $O(n \log n)$ | Chia đôi theo độ sâu $\log_2(n)$ tầng và trộn tổng cộng $n$ phần tử ở mỗi tầng. |
| Bộ nhớ phụ cực đại | $O(n)$ | Cần cấp phát các danh sách tạm `left`, `right`, `result` khi cắt và trộn. |
| Ngăn xếp đệ quy | $O(\log n)$ | Chiều cao cây nhị phân chia đôi là $\lceil \log_2(n) \rceil$ khung lời gọi đồng thời. |
