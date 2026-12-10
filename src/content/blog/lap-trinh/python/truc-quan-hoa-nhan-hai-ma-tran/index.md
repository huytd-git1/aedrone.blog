---
title: "Trực quan hóa thuật toán nhân hai ma trận trong Python"
slug: "truc-quan-hoa-nhan-hai-ma-tran"
description: "Mô phỏng từng bước 3 vòng lặp lồng nhau i, j, k khi nhân hai ma trận A × B = C, theo dõi biến debug và kiểm tra điều kiện kích thước."
date: "2026-12-10"
tags:
  - "Python"
  - "Vòng lặp"
  - "Ma trận"
  - "Trực quan hóa"
draft: false
---

## Mô phỏng tương tác từng bước

Bạn có thể chạy thử trực tiếp ngay bên dưới (hỗ trợ phím `Space` để chạy/tạm dừng, phím mũi tên `←` / `→` để đi từng bước, chọn dữ liệu mẫu hoặc nhập ma trận tùy chỉnh).

<div class="demo-embed">
  <div class="demo-toolbar">
    <strong>Trình trực quan hóa: Nhân hai ma trận (A × B = C)</strong>
    <a href="/demos/nhan-hai-ma-tran.html" target="_blank" rel="noopener noreferrer" class="btn" style="padding: 0.3rem 0.7rem; font-size: 0.82rem;">Mở toàn màn hình ↗</a>
  </div>
  <iframe
    src="/demos/nhan-hai-ma-tran.html"
    title="Trực Quan Hóa Thuật Toán: Nhân Hai Ma Trận"
    class="demo-iframe"
    loading="lazy"
    allowfullscreen
  ></iframe>
</div>

## Tóm tắt thuật toán

Cho ma trận $A$ kích thước $m \times n$ và ma trận $B$ kích thước $r \times p$:

- **Điều kiện nhân được:** Số cột của $A$ phải bằng số hàng của $B$ ($n = r$). Nếu $n \neq r$, chương trình in `"KHONG NHAN DUOC"` và kết thúc sớm.
- **Kích thước ma trận kết quả $C$:** $m \times p$.
- **Công thức mỗi phần tử:**

$$
C[i][j] = \sum_{k=0}^{n-1} A[i][k] \cdot B[k][j]
$$

- **Độ phức tạp:** $O(m \cdot n \cdot p)$ thời gian, $O(m \cdot p)$ không gian cho ma trận kết quả $C$.

```python
def solve():
    m, n = map(int, input().split())
    A = [list(map(int, input().split())) for _ in range(m)]

    r, p = map(int, input().split())
    B = [list(map(int, input().split())) for _ in range(r)]

    if n != r:
        print("KHONG NHAN DUOC")
        return

    C = [[0] * p for _ in range(m)]
    for i in range(m):
        for j in range(p):
            for k in range(n):
                C[i][j] += A[i][k] * B[k][j]

    for row in C:
        print(*row)
```
