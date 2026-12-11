---
title: "Insertion Sort – Sắp xếp chèn trong Python"
slug: "truc-quan-hoa-insertion-sort"
description: "Mô phỏng trực quan từng bước thuật toán sắp xếp chèn (Insertion Sort): lấy phần tử key, dịch các phần tử lớn hơn sang phải và chèn đúng vị trí."
date: "2026-12-11"
tags:
  - "Python"
  - "Vòng lặp"
  - "Sắp xếp"
  - "Trực quan hóa"
draft: false
---

## Mô phỏng tương tác từng bước

Quan sát cách thuật toán lấy từng phần tử `key = arr[i]`, dịch chuyển các phần tử lớn hơn trong đoạn đầu đã sắp xếp sang phải bằng vòng lặp `while` và chèn `key` vào vị trí `j + 1`.

<div class="demo-embed">
  <div class="demo-toolbar">
    <strong>Trình trực quan hóa: Insertion Sort – Sắp xếp chèn</strong>
    <a href="/demos/insertion-sort/index.html" target="_blank" rel="noopener noreferrer" class="btn" style="padding: 0.3rem 0.7rem; font-size: 0.82rem;">Mở toàn màn hình ↗</a>
  </div>
  <iframe
    src="/demos/insertion-sort/index.html"
    title="Insertion Sort – Sắp xếp chèn"
    class="demo-iframe"
    loading="lazy"
    allowfullscreen
  ></iframe>
</div>

## Cài đặt bằng Python

```python
def insertion_sort(arr):
    for i in range(1, len(arr)):
        key = arr[i]
        j = i - 1

        while j >= 0 and arr[j] > key:
            arr[j + 1] = arr[j]
            j -= 1

        arr[j + 1] = key

    return arr
```

## Kiến thức cần nhớ

- **Ý tưởng chính:** Giống cách xếp bài trên tay — mỗi lượt lấy phần tử `key = arr[i]` và chèn vào đúng vị trí trong đoạn đầu `[0 .. i - 1]` vốn đã có thứ tự tăng dần.
- **Tính ổn định:** Vì vòng lặp chỉ dịch khi `arr[j] > key` (dừng lại nếu `arr[j] == key`), các phần tử bằng nhau luôn giữ nguyên thứ tự tương đối ban đầu.
- **Độ phức tạp:**

| Trường hợp | Độ phức tạp | Mô tả |
| --- | --- | --- |
| Tốt nhất | $O(n)$ | Khi danh sách đã tăng dần: mỗi phần tử chỉ so sánh 1 lần và không cần dịch chuyển. |
| Trung bình | $O(n^2)$ | Trung bình mỗi phần tử dịch qua khoảng một nửa đoạn đầu đã sắp xếp. |
| Xấu nhất | $O(n^2)$ | Khi danh sách giảm dần hoàn toàn: mọi phần tử đứng trước `key` đều phải dịch sang phải. |
| Bộ nhớ phụ | $O(1)$ | Chỉ dùng thêm các biến cố định (`i`, `j`, `key`), sắp xếp tại chỗ (*in-place*). |
