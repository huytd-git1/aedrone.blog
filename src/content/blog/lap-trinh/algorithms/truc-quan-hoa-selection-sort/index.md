---
title: "Selection Sort – Sắp xếp chọn trong Python"
slug: "truc-quan-hoa-selection-sort"
description: "Mô phỏng trực quan từng bước thuật toán sắp xếp chọn (Selection Sort) dùng i, j, min_idx để tìm phần tử nhỏ nhất ở mỗi lượt và hoán đổi về đầu đoạn."
date: "2026-12-11"
tags:
  - "Python"
  - "Vòng lặp"
  - "Sắp xếp"
  - "Trực quan hóa"
draft: false
---

## Mô phỏng tương tác từng bước

Quan sát cách thuật toán dùng các chỉ số `i`, `j` và `min_idx` để tìm phần tử nhỏ nhất trong phần chưa sắp xếp ở mỗi lượt, sau đó hoán đổi trực tiếp về vị trí `i` (nếu `min_idx != i`).

<div class="demo-embed">
  <div class="demo-toolbar">
    <strong>Trình trực quan hóa: Selection Sort – Sắp xếp chọn</strong>
    <a href="/demos/selection-sort/index.html" target="_blank" rel="noopener noreferrer" class="btn" style="padding: 0.3rem 0.7rem; font-size: 0.82rem;">Mở toàn màn hình ↗</a>
  </div>
  <iframe
    src="/demos/selection-sort/index.html"
    title="Selection Sort – Sắp xếp chọn"
    class="demo-iframe"
    loading="lazy"
    allowfullscreen
  ></iframe>
</div>

## Cài đặt bằng Python

```python
def selection_sort(arr):
    n = len(arr)

    for i in range(n - 1):
        min_idx = i

        for j in range(i + 1, n):
            if arr[j] < arr[min_idx]:
                min_idx = j

        if min_idx != i:
            arr[i], arr[min_idx] = arr[min_idx], arr[i]

    return arr
```

## Kiến thức cần nhớ

- **Ý tưởng chính:** Ở mỗi lượt `i`, tìm vị trí `min_idx` chứa giá trị nhỏ nhất trong đoạn `[i .. n - 1]` và đưa về vị trí `i`. Thuật toán sắp xếp tại chỗ (*in-place*) và **không dừng sớm** kể cả khi danh sách đã có thứ tự tăng dần.
- **Tính không ổn định:** Phiên bản hoán đổi trực tiếp `arr[i]` với `arr[min_idx]` có thể làm thay đổi thứ tự tương đối của các phần tử bằng nhau (ví dụ `[4a, 4b, 2]` → `[2, 4b, 4a]`).
- **Số phép so sánh cố định & ít hoán đổi:**
  - Tổng số phép so sánh luôn bằng $\frac{n(n - 1)}{2}$.
  - Số lần hoán đổi tối đa chỉ là $\max(0, n - 1)$ (mỗi lượt hoán đổi nhiều nhất 1 lần).
- **Độ phức tạp:**

| Tiêu chí | Độ phức tạp | Mô tả |
| --- | --- | --- |
| Tốt nhất, trung bình, xấu nhất | $O(n^2)$ | Luôn phải duyệt hết phần chưa sắp xếp để chắc chắn tìm được giá trị nhỏ nhất. |
| Số lần hoán đổi tối đa | $O(n)$ | Tối đa $n - 1$ lần hoán đổi — hữu ích khi chi phí ghi/hoán đổi lớn. |
| Bộ nhớ phụ | $O(1)$ | Chỉ dùng thêm các biến cố định (`n`, `i`, `j`, `min_idx`). |
