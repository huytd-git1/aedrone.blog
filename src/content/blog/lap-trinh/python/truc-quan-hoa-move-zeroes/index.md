---
title: "Trực quan hóa thuật toán Move Zeroes (Hai con trỏ) trong Python"
slug: "truc-quan-hoa-move-zeroes"
description: "Mô phỏng trực quan kỹ thuật hai con trỏ (read và write) đưa toàn bộ số 0 về cuối mảng với độ phức tạp O(N) thời gian và O(1) không gian."
date: "2026-12-10"
tags:
  - "Python"
  - "Vòng lặp"
  - "Cấu trúc dữ liệu"
  - "Trực quan hóa"
draft: false
---

## Mô phỏng tương tác hai con trỏ

Chạy từng bước bên dưới để quan sát cách hai con trỏ `read` và `write` di chuyển trên mảng `nums` (hỗ trợ phím `Space`, `←`, `→` và nhập mảng tùy chỉnh).

<div class="demo-embed">
  <div class="demo-toolbar">
    <strong>Trình trực quan hóa: Move Zeroes (Two Pointers)</strong>
    <a href="/demos/move-zeroes.html" target="_blank" rel="noopener noreferrer" class="btn" style="padding: 0.3rem 0.7rem; font-size: 0.82rem;">Mở toàn màn hình ↗</a>
  </div>
  <iframe
    src="/demos/move-zeroes.html"
    title="Trực Quan Hóa Thuật Toán: Move Zeroes"
    class="demo-iframe"
    loading="lazy"
    allowfullscreen
  ></iframe>
</div>

## Ý tưởng thuật toán

Bài toán yêu cầu đưa tất cả các phần tử bằng `0` về cuối danh sách `nums` ngay tại chỗ (*in-place*), đồng thời giữ nguyên thứ tự tương đối của các phần tử khác `0`:

1. **Vòng lặp 1 (`read` duyệt từ `0` đến `len(nums) - 1`):** Mỗi khi gặp `nums[read] != 0`, ghi giá trị đó vào `nums[write]` rồi tăng `write += 1`.
2. **Vòng lặp 2 (`i` chạy từ `write` đến `len(nums) - 1`):** Điền `0` vào toàn bộ phần đuôi còn lại của mảng.
3. **Độ phức tạp:** $O(N)$ thời gian, $O(1)$ không gian phụ.

```python
def move_zeroes(nums):
    write = 0

    # Đưa các phần tử khác 0 về đầu, giữ nguyên thứ tự.
    for read in range(len(nums)):
        if nums[read] != 0:
            nums[write] = nums[read]
            write += 1

    # Điền 0 vào các vị trí còn lại.
    for i in range(write, len(nums)):
        nums[i] = 0
```
