---
title: "Hàm và vòng lặp trong Python cho tính toán kỹ thuật"
slug: "ham-va-vong-lap-python"
description: "Cách tổ chức hàm thuần túy, vòng lặp for/while và tối ưu hiệu năng cơ bản khi viết script kỹ thuật bằng Python."
date: "2026-11-15"
tags:
  - "Python"
  - "  toán   ứng dụng "
cover: "./images/luu-do.png"
coverAlt: "Lưu đồ cấu trúc hàm và vòng lặp trong Python"
draft: false
---

## Tách nhỏ bài toán bằng hàm

Một hàm tốt nên đảm nhận một nhiệm vụ rõ ràng, nhận đầu vào tường minh và trả về kết quả thay vì sửa trực tiếp biến toàn cục.

![Lưu đồ thực thi vòng lặp và điều kiện dừng](./images/luu-do.png)

## Vòng lặp `for` và `while`

Khi biết trước tập phần tử hoặc số bước thời gian mô phỏng, ưu tiên dùng `for` kết hợp `enumerate` hoặc `zip`. Khi điều kiện dừng phụ thuộc vào sai số hội tụ $\varepsilon$, hãy dùng `while`:

$$
|x_{k+1} - x_k| < \varepsilon
$$

```python
def fixed_point_iteration(x0: float, tol: float = 1e-6, max_iter: int = 100) -> float:
    x = x0
    for step in range(max_iter):
        x_next = 0.5 * (x + 2.0 / x)
        if abs(x_next - x) < tol:
            return x_next
        x = x_next
    return x
```

### Bảng tóm tắt cấu trúc lặp

| Cấu trúc | Khi nào dùng | Từ khóa điều khiển |
| --- | --- | --- |
| `for ... in` | Duyệt danh sách, dãy bước | `break`, `continue` |
| `while` | Lặp đến khi đạt điều kiện hội tụ | `break`, `continue` |
| List comprehension | Biến đổi nhanh danh sách ngắn | `if ... else` |
