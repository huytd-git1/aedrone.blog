---
title: "Vòng lặp trong Python và các lỗi thường gặp"
slug: "vong-lap-trong-python"
description: "Tổng hợp kiến thức về vòng lặp for, while, duyệt chỉ số, list comprehension cùng các lỗi cú pháp, lỗi khi chạy và lỗi logic thường gặp."
date: "2026-11-28"
tags:
  - "Python"
  - "Vòng lặp"
  - "Gỡ lỗi"
cover: "./images/luu-do.png"
coverAlt: "Lưu đồ thực thi vòng lặp và điều kiện dừng trong Python"
draft: false
---

Trước khi đi vào chi tiết về vòng lặp, cần phân biệt ba nhóm lỗi trong Python:

| Nhóm lỗi | Thời điểm xuất hiện | Ví dụ |
| --- | --- | --- |
| **Lỗi cú pháp** | Khi Python phân tích, biên dịch mã thành bytecode. | Thiếu `:`, sai thụt lề, `break` ngoài vòng lặp. |
| **Lỗi khi chạy** | Khi thực hiện một câu lệnh. | Chia cho 0, truy cập vượt chỉ số, duyệt số nguyên. |
| **Lỗi logic** | Chương trình chạy nhưng kết quả sai hoặc không kết thúc. | Thiếu bước cập nhật trong `while`, `range(1, n)` thiếu $n$. |

Vì vậy, **không phải tất cả thông báo lỗi trong Python đều là lỗi biên dịch**. Thông báo cụ thể có thể khác đôi chút giữa các phiên bản Python ([tài liệu Python về lỗi và ngoại lệ](https://docs.python.org/3/tutorial/errors.html)).

## 1. Tổng hợp kiến thức về vòng lặp

| Nội dung | Cú pháp hoặc cách sử dụng | Điểm cần nhớ |
| --- | --- | --- |
| **Duyệt phần tử bằng `for`** | `for x in numbers:` | Phù hợp khi cần đọc, xử lý từng giá trị. |
| **Duyệt chuỗi** | `for char in text:` | Mỗi lần nhận một ký tự. |
| **Duyệt bằng `range()`** | `range(start, stop, step)` | Không lấy `stop`; `step` không được bằng 0. |
| **Duyệt chỉ số** | `for i in range(len(numbers)):` | Có thể sửa phần tử bằng `numbers[i]`. |
| **Duyệt vị trí và giá trị** | `for i, x in enumerate(numbers):` | Nhận đồng thời chỉ số và phần tử. |
| **Duyệt nhiều dãy** | `for x, y in zip(a, b):` | Mặc định dừng theo dãy ngắn nhất. |
| **Vòng lặp `while`** | `while condition:` | Lặp khi điều kiện còn đúng. |
| **Biến tích lũy** | `total += x` | Khởi tạo trước vòng lặp, cập nhật trong vòng lặp. |
| **Vòng lặp lồng nhau** | Một vòng lặp nằm trong vòng lặp khác. | Dùng cho bảng, ma trận hoặc tổ hợp các phần tử. |
| **`break`** | Đặt trong vòng lặp. | Thoát vòng lặp gần nhất. |
| **`continue`** | Đặt trong vòng lặp. | Bỏ qua phần còn lại của lần lặp hiện tại. |
| **`else` của vòng lặp** | Đặt cùng mức thụt lề với `for` hoặc `while`. | Chạy khi vòng lặp kết thúc bình thường, không qua `break`. |
| **List comprehension** | `[x * 2 for x in numbers]` | Tạo danh sách mới bằng biểu thức ngắn. |

Với vòng lặp lồng nhau, `break` chỉ kết thúc vòng trong cùng chứa nó. `else` cũng không chạy nếu vòng lặp bị kết thúc bằng `return` hoặc một ngoại lệ ([tài liệu Python về luồng điều khiển](https://docs.python.org/3/tutorial/controlflow.html)).

![Lưu đồ thực thi vòng lặp và điều kiện dừng trong Python](./images/luu-do.png)

### Ví dụ: tính tổng, đếm và tính trung bình

```python
numbers = [2, 4, 6, 8]

total = 0
count = 0

for number in numbers:
    total += number
    count += 1

if count > 0:
    average = total / count
    print(average)                # 5.0
```

### Ví dụ: `while`, bước cập nhật và điều kiện dừng

```python
n = 5
total = 0
i = 1

while i <= n:
    total += i
    i += 1

print(total)                      # 15
```

### Ví dụ: xử lý danh sách hai chiều

```python
table = [
    [1, 2, 3],
    [4, 5]
]

total = 0

for row in table:
    for value in row:
        total += value

print(total)                      # 15
```

Nếu cần sửa trực tiếp từng phần tử:

```python
for i in range(len(table)):
    for j in range(len(table[i])):
        table[i][j] += 1
```

Dùng `len(table[i])` để xử lý được cả bảng có các hàng dài khác nhau.

## 2. Lỗi cú pháp thường gặp với vòng lặp

Các ví dụ dưới đây là những đoạn mã sai độc lập:

| Lỗi | Ví dụ sai | Thông báo thường gặp | Cách sửa |
| --- | --- | --- | --- |
| **Thiếu dấu `:`** | `for i in range(5)` | `SyntaxError: expected ':'` | Thêm `:` sau dòng mở đầu vòng lặp. |
| **Không thụt lề thân khối** | Dòng sau `for`, `while` không được thụt vào. | `IndentationError: expected an indented block ...` | Thụt lề thân khối, thường dùng 4 dấu cách. |
| **Thụt lề không khớp** | Các câu lệnh cùng khối có mức thụt lề khác nhau. | `IndentationError: unindent does not match any outer indentation level` | Căn lại các dòng cùng khối. |
| **Trộn tab và dấu cách không nhất quán** | Dùng tab và dấu cách làm mức thụt lề bị mâu thuẫn. | `TabError: inconsistent use of tabs and spaces in indentation` | Chuyển toàn bộ thụt lề sang dấu cách. |
| **`break` ngoài vòng lặp** | Viết `break` ở cấp ngoài cùng. | `SyntaxError: 'break' outside loop` | Đặt trong `for` hoặc `while`. |
| **`continue` ngoài vòng lặp** | Viết `continue` ở cấp ngoài cùng. | `SyntaxError: 'continue' not properly in loop` | Đặt trong vòng lặp. |

`IndentationError` là một dạng của `SyntaxError`; `TabError` là một dạng của `IndentationError` ([danh sách ngoại lệ chuẩn của Python](https://docs.python.org/3/library/exceptions.html)).

## 3. Lỗi khi chạy liên quan đến vòng lặp

Đây là những trường hợp mã hợp lệ về cú pháp nhưng thao tác hoặc dữ liệu không phù hợp khi thực hiện:

| Ví dụ gây lỗi | Thông báo thường gặp | Nguyên nhân và cách sửa |
| --- | --- | --- |
| `for i in 5: ...` | `TypeError: 'int' object is not iterable` | Số nguyên không phải đối tượng có thể duyệt. Dùng `range(5)` nếu muốn lặp 5 lần. |
| `range(2.5)` | `TypeError: 'float' object cannot be interpreted as an integer` | `range()` yêu cầu các đối số có kiểu số nguyên phù hợp. |
| `range(1, 10, 0)` | `ValueError: range() arg 3 must not be zero` | Bước nhảy bằng 0. Chọn bước khác 0. |
| `a = [1, 2]; print(a[2])` | `IndexError: list index out of range` | Chỉ số vượt phạm vi. Chỉ số hợp lệ ở đây là `0`, `1`. |
| `total += x` khi chưa tạo `total` | `NameError` hoặc `UnboundLocalError` tùy phạm vi. | Khởi tạo `total = 0` trước khi cộng dồn. |
| `sum(a) / len(a)` với `a = []` | `ZeroDivisionError: division by zero` | Danh sách rỗng. Kiểm tra trước khi tính trung bình. |
| `for i, x in [10, 20]: ...` | `TypeError: cannot unpack non-iterable int object` | Mỗi phần tử là số, không phải cặp giá trị. Dùng `enumerate([10, 20])`. |

## 4. Lỗi logic khi dùng vòng lặp

| Lỗi logic | Hậu quả | Cách sửa |
| --- | --- | --- |
| Dùng `range(1, n)` để tính tổng từ 1 đến $n$. | Thiếu số $n$. | Dùng `range(1, n + 1)`. |
| Khởi tạo `total = 0` bên trong vòng lặp. | Tổng bị xóa sau mỗi lần lặp. | Khởi tạo trước vòng lặp. |
| Thiếu bước cập nhật trong `while`. | Có thể lặp vô hạn. | Bảo đảm trạng thái tiến đến điều kiện dừng. |
| Dùng `for x in a: x += 1` để tăng các số trong danh sách. | Danh sách gốc không thay đổi. | Gán vào `a[i]` hoặc tạo danh sách mới. |
| Xóa phần tử danh sách trong khi đang duyệt chính danh sách đó. | Có thể bỏ sót phần tử. | Tạo danh sách đã lọc hoặc duyệt bản sao phù hợp. |
| Dùng `zip()` với hai dãy khác độ dài nhưng mong xử lý hết cả hai. | Phần dư của dãy dài hơn bị bỏ qua. | Kiểm tra độ dài hoặc chọn cách ghép phù hợp. |
