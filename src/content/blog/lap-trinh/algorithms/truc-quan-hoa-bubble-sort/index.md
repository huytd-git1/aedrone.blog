---
title: "Bubble Sort – Sắp xếp nổi bọt trong Python"
slug: "truc-quan-hoa-bubble-sort"
description: "Mô phỏng trực quan từng lượt so sánh, hoán đổi hai phần tử liền kề và tối ưu dừng sớm với biến swapped trong thuật toán Bubble Sort."
date: "2026-12-11"
tags:
  - "Python"
  - "Vòng lặp"
  - "Sắp xếp"
  - "Trực quan hóa"
draft: false
---

## Mô phỏng tương tác từng bước

Quan sát từng lượt so sánh hai phần tử liền kề `arr[j]` và `arr[j + 1]`, chuyển động hoán đổi khi `arr[j] > arr[j + 1]` và cơ chế dừng sớm nhờ biến `swapped` khi danh sách đã có thứ tự tăng dần.

<div class="demo-embed">
  <div class="demo-toolbar">
    <strong>Trình trực quan hóa: Bubble Sort – Sắp xếp nổi bọt</strong>
    <a href="/demos/bubble-sort/index.html" target="_blank" rel="noopener noreferrer" class="btn" style="padding: 0.3rem 0.7rem; font-size: 0.82rem;">Mở toàn màn hình ↗</a>
  </div>
  <iframe
    src="/demos/bubble-sort/index.html"
    title="Bubble Sort – Sắp xếp nổi bọt"
    class="demo-iframe"
    loading="lazy"
    allowfullscreen
  ></iframe>
</div>

## Cài đặt bằng Python

```python
def bubble_sort(arr):
    n = len(arr)

    for i in range(n - 1):
        swapped = False

        for j in range(n - 1 - i):
            if arr[j] > arr[j + 1]:
                arr[j], arr[j + 1] = arr[j + 1], arr[j]
                swapped = True

        if not swapped:
            break

    return arr
```

## Kiến thức cần nhớ

- **Cơ chế nổi bọt:** Sau mỗi lượt `i`, phần tử lớn nhất trong đoạn chưa sắp xếp sẽ "nổi" về đúng vị trí ở cuối đoạn (`n - 1 - i`), nên lượt sau không cần xét lại phần tử đó.
- **Tối ưu dừng sớm (`swapped`):** Nếu trong suốt một lượt không có cặp nào bị hoán đổi (`swapped == False`), danh sách đã tăng dần hoàn toàn và vòng lặp dừng ngay qua `break`.
- **Tính ổn định:** Vì chỉ hoán đổi khi `arr[j] > arr[j + 1]` (không hoán đổi khi bằng nhau), các phần tử có giá trị bằng nhau giữ nguyên thứ tự tương đối ban đầu.
- **Độ phức tạp:**

| Trường hợp | Độ phức tạp | Mô tả |
| --- | --- | --- |
| Tốt nhất | $O(n)$ | Nhờ cờ `swapped` dừng sớm ngay sau lượt đầu tiên khi danh sách đã tăng dần. |
| Trung bình | $O(n^2)$ | Với dữ liệu ngẫu nhiên, số phép so sánh và hoán đổi tỉ lệ với bình phương độ dài danh sách. |
| Xấu nhất | $O(n^2)$ | Khi danh sách xếp giảm dần hoàn toàn, mọi cặp ở mỗi lượt đều phải so sánh và hoán đổi. |
| Bộ nhớ phụ | $O(1)$ | Chỉ dùng các biến tạm cố định (`n`, `i`, `j`, `swapped`), sắp xếp tại chỗ. |
