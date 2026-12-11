---
title: "Quick Sort – Sắp xếp nhanh (Phân hoạch Lomuto)"
slug: "truc-quan-hoa-quick-sort"
description: "Mô phỏng trực quan thuật toán Quick Sort với phân hoạch Lomuto (pivot = arr[high]), theo dõi con trỏ i, j và cây lời gọi đệ quy hai đoạn con."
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

Quan sát từng bước phân hoạch đoạn `[low, high]` quanh phần tử chốt `pivot = arr[high]` theo lược đồ Lomuto và quá trình đệ quy sắp xếp hai đoạn con trái, phải.

<div class="demo-embed">
  <div class="demo-toolbar">
    <strong>Trình trực quan hóa: Quick Sort – Sắp xếp nhanh (Lomuto)</strong>
    <a href="/demos/quick-sort/index.html" target="_blank" rel="noopener noreferrer" class="btn" style="padding: 0.3rem 0.7rem; font-size: 0.82rem;">Mở toàn màn hình ↗</a>
  </div>
  <iframe
    src="/demos/quick-sort/index.html"
    title="Quick Sort – Sắp xếp nhanh"
    class="demo-iframe"
    loading="lazy"
    allowfullscreen
  ></iframe>
</div>

## Cài đặt bằng Python (Lomuto)

```python
def partition(arr, low, high):
    pivot = arr[high]
    i = low - 1

    for j in range(low, high):
        if arr[j] <= pivot:
            i += 1
            arr[i], arr[j] = arr[j], arr[i]

    arr[i + 1], arr[high] = arr[high], arr[i + 1]
    return i + 1


def quick_sort(arr, low, high):
    if low < high:
        p = partition(arr, low, high)
        quick_sort(arr, low, p - 1)
        quick_sort(arr, p + 1, high)


# Cách gọi:
quick_sort(arr, 0, len(arr) - 1)
```

## Kiến thức cần nhớ

- **Ý tưởng phân hoạch Lomuto:** Chọn `pivot = arr[high]`, duyệt `j` từ `low` đến `high - 1` để gom các phần tử `<= pivot` sang bên trái chỉ số `i`, sau đó đưa `pivot` về đúng vị trí cuối cùng `i + 1`. Mỗi lần phân hoạch đoạn độ dài $m$ thực hiện $m - 1$ phép so sánh với `pivot`.
- **Phân hoạch tại chỗ nhưng tốn ngăn xếp đệ quy:** Thuật toán đổi chỗ trực tiếp trên `arr` (*in-place*) không cần danh sách phụ, nhưng các lời gọi đệ quy chiếm không gian ngăn xếp từ $O(\log n)$ đến $O(n)$.
- **Tính không ổn định & trường hợp lệch:** Phiên bản Lomuto có thể làm đổi thứ tự tương đối của các phần tử bằng nhau (ví dụ `[4a, 4b, 2]` → `[2, 4b, 4a]`). Ngoài ra, chọn cố định phần tử cuối làm `pivot` sẽ gây phân hoạch lệch $O(n^2)$ nếu danh sách đã tăng dần, giảm dần hoặc toàn phần tử bằng nhau.
- **Độ phức tạp:**

| Tiêu chí | Độ phức tạp | Mô tả |
| --- | --- | --- |
| Tốt nhất & trung bình | $O(n \log n)$ | Khi phân hoạch chia đoạn gần cân bằng, độ sâu cây đệ quy là $O(\log n)$. |
| Xấu nhất | $O(n^2)$ | Xảy ra khi phân hoạch lệch hoàn toàn (đã tăng dần, giảm dần hoặc toàn số bằng nhau). |
| Ngăn xếp đệ quy | $O(\log n) \dots O(n)$ | Cân bằng tốn $O(\log n)$; phân hoạch lệch xấu nhất tốn $O(n)$. |
