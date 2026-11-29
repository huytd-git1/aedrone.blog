---
title: "Quaternion trong mô hình động lực học UAV"
slug: "quaternion-trong-mo-hinh-uav"
description: "Biểu diễn tư thế bay của UAV bằng quaternion để tránh khóa gimbal và tối ưu phép nội suy góc quay."
date: "2026-11-20"
updatedDate: "2026-11-25"
tags:
  - "Đại số tuyến tính"
  - "UAV"
  - "Toán ứng dụng"
cover: "./images/so-do-he-truc.webp"
coverAlt: "Sơ đồ hệ trục tọa độ thân máy bay và quaternion đơn vị"
draft: false
---

## Tại sao dùng Quaternion thay cho góc Euler?

Khi mô phỏng chuyển động quay ba chiều của **UAV** (máy bay không người lái), góc Euler ($\phi, \theta, \psi$) dễ gặp hiện tượng *gimbal lock* khi góc chúc ngóc $\theta = \pm 90^\circ$. Quaternion đơn vị khắc phục hoàn toàn nhược điểm này với bốn tham số:

$$
\mathbf{q} = q_0 + q_1 \mathbf{i} + q_2 \mathbf{j} + q_3 \mathbf{k}, \quad \|\mathbf{q}\| = \sqrt{q_0^2 + q_1^2 + q_2^2 + q_3^2} = 1
$$

![Sơ đồ hệ trục tọa độ thân và quán tính](./images/so-do-he-truc.webp)

## Phương trình động học quay

Đạo hàm theo thời gian của quaternion liên hệ trực tiếp với vận tốc góc $\boldsymbol{\omega} = [p, q, r]^T$ trong hệ tọa độ thân:

$$
\dot{\mathbf{q}} = \frac{1}{2} \mathbf{q} \otimes \begin{bmatrix} 0 \\ \boldsymbol{\omega} \end{bmatrix}
$$

### So sánh góc Euler và Quaternion

| Tiêu chí | Góc Euler | Quaternion |
| --- | --- | --- |
| Số tham số | 3 | 4 |
| Khóa gimbal | Có tại $\theta = \pm 90^\circ$ | Không |
| Chi phí tính toán | Dùng lượng giác ($\sin, \cos$) | Nhân đại số nhanh |
| Trực quan cho con người | Rất cao | Trung bình |

## Ví dụ chuẩn hóa Quaternion bằng Python

```python
import math


def normalize_quaternion(q: tuple[float, float, float, float]) -> tuple[float, float, float, float]:
    w, x, y, z = q
    norm = math.sqrt(w * w + x * x + y * y + z * z)
    if norm == 0.0:
        return (1.0, 0.0, 0.0, 0.0)
    return (w / norm, x / norm, y / norm, z / norm)
```

### Lưu ý khi tích phân số

Sau mỗi bước tích phân Runge–Kutta, sai số dấu phẩy động làm $\|\mathbf{q}\|$ lệch khỏi $1$, vì vậy cần chuẩn hóa lại $\mathbf{q} \leftarrow \mathbf{q} / \|\mathbf{q}\|$.
