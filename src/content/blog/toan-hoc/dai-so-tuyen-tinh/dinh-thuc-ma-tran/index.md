---
title: "Định thức ma trận và ý nghĩa hình học"
slug: "dinh-thuc-ma-tran"
description: "Hiểu định thức của ma trận vuông qua hệ số co giãn thể tích và điều kiện khả nghịch của hệ phương trình tuyến tính."
date: "2026-11-24"
tags:
  - "  đại số   TUYẾN TÍNH "
  - "Toán ứng dụng"
cover: "./images/bia-ma-tran.webp"
coverAlt: "Minh họa phép biến đổi tuyến tính và định thức ma trận"
draft: false
---

## Định nghĩa và công thức ma trận $2 \times 2$

Với ma trận vuông $A \in \mathbb{R}^{2 \times 2}$:

$$
A = \begin{pmatrix} a & b \\ c & d \end{pmatrix}, \quad \det(A) = ad - bc
$$

Về mặt hình học, $|\det(A)|$ chính là **hệ số tỉ lệ diện tích** (hoặc thể tích trong $\mathbb{R}^n$) khi áp dụng phép biến đổi tuyến tính $x \mapsto Ax$.

![Minh họa biến đổi diện tích theo định thức](./images/bia-ma-tran.webp)

## Các tính chất quan trọng

1. $\det(AB) = \det(A)\det(B)$
2. $\det(A^T) = \det(A)$
3. Ma trận $A$ khả nghịch khi và chỉ khi $\det(A) \neq 0$

### Ví dụ kiểm tra nhanh bằng TypeScript

```ts
export function det2x2(m: [[number, number], [number, number]]): number {
  return m[0][0] * m[1][1] - m[0][1] * m[1][0];
}
```

| Giá trị $\det(A)$ | Ý nghĩa hình học | Tính khả nghịch |
| --- | --- | --- |
| $\det(A) > 0$ | Giữ nguyên định hướng không gian | Khả nghịch |
| $\det(A) < 0$ | Đảo ngược định hướng | Khả nghịch |
| $\det(A) = 0$ | Suy biến về chiều thấp hơn | Không khả nghịch |
