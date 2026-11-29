---
title: "Hàm, module và các lỗi thường gặp trong Python"
slug: "ham-trong-python"
description: "Tổng hợp kiến thức về định nghĩa hàm, phạm vi biến, gọi hàm từ file khác và phân tích các lỗi cú pháp, lỗi khi chạy, lỗi logic cùng cách đọc Traceback."
date: "2026-11-29"
tags:
  - "Python"
  - "Hàm"
  - "Gỡ lỗi"
draft: false
---

Trước hết, cần phân biệt ba nhóm lỗi trong Python:

| Nhóm lỗi | Thời điểm xuất hiện | Ví dụ |
| --- | --- | --- |
| **Lỗi cú pháp** | Khi Python phân tích, biên dịch mã thành bytecode. | Thiếu `:`, sai thụt lề, `return` ngoài hàm. |
| **Lỗi khi chạy** | Khi thực hiện một câu lệnh. | Chia cho 0, gọi hàm thiếu đối số, sai tên hàm nhập từ file khác. |
| **Lỗi logic** | Chương trình chạy nhưng kết quả sai hoặc không kết thúc. | Đặt `return` sai vị trí trong vòng lặp, dùng tham số mặc định dạng danh sách rỗng. |

Vì vậy, **không phải tất cả thông báo lỗi trong Python đều là lỗi biên dịch**. Thông báo cụ thể có thể khác đôi chút giữa các phiên bản Python ([tài liệu Python về lỗi và ngoại lệ](https://docs.python.org/3/tutorial/errors.html)).

## 1. Tổng hợp kiến thức về hàm

| Nội dung | Ý nghĩa | Ví dụ |
| --- | --- | --- |
| **Định nghĩa hàm** | Tạo một khối mã có tên. | `def cong(a, b):` |
| **Gọi hàm** | Yêu cầu thực hiện thân hàm. | `cong(2, 3)` |
| **Tham số — parameter** | Tên biến trong định nghĩa hàm. | `a`, `b` |
| **Đối số — argument** | Giá trị truyền vào khi gọi. | `2`, `3` |
| **`return`** | Trả kết quả và kết thúc lời gọi hàm hiện tại. | `return a + b` |
| **`print()`** | Hiển thị dữ liệu. | `print(a + b)` |
| **Tham số mặc định** | Dùng giá trị có sẵn nếu không truyền đối số. | `def weight(m, g=9.81):` |
| **Đối số từ khóa** | Truyền dữ liệu theo tên tham số. | `weight(m=2, g=1.62)` |
| **Trả về nhiều giá trị** | Thường trả một tuple để tách ra các biến. | `return total, count` |
| **Biến cục bộ** | Biến trong phạm vi hàm. | `total` được tạo trong hàm. |
| **Biến toàn cục** | Biến ở cấp module. | Hằng số `GRAVITY = 9.81` |
| **Tác động phụ** | Hàm sửa dữ liệu hoặc trạng thái bên ngoài. | Thay đổi danh sách đầu vào. |
| **Docstring** | Mô tả mục đích, đầu vào, đầu ra, điều kiện sử dụng. | Chuỗi đầu tiên trong thân hàm. |
| **Type hints** | Chú thích kiểu dữ liệu. | `def square(x: float) -> float:` |
| **`*args`** | Nhận nhiều đối số vị trí, tập hợp thành tuple. | `def total(*numbers):` |
| **`**kwargs`** | Nhận nhiều đối số từ khóa, tập hợp thành dictionary. | `def configure(**options):` |
| **Hàm đệ quy** | Hàm gọi lại chính nó. | Tính giai thừa. |
| **Hàm làm đối số** | Truyền hàm vào một hàm khác. | `sorted(data, key=abs)` |
| **`lambda`** | Tạo hàm ngắn gồm một biểu thức. | `lambda x: x ** 2` |

Hàm không thực hiện `return` có giá trị sẽ trả về `None`. Giá trị mặc định được tạo khi định nghĩa hàm; vì vậy cần thận trọng với mặc định là danh sách hoặc dictionary ([tài liệu Python về định nghĩa hàm](https://docs.python.org/3/tutorial/controlflow.html)).

### Ví dụ: hàm có đặc tả, kiểm tra đầu vào và kiểm thử

```python
def average(numbers):
    """
    Trả về trung bình cộng của danh sách số không rỗng.
    Không thay đổi danh sách đầu vào.
    Phát sinh ValueError nếu danh sách rỗng.
    """
    if len(numbers) == 0:
        raise ValueError("Danh sách không được rỗng")

    total = 0
    for number in numbers:
        total += number

    return total / len(numbers)


assert average([2, 4, 6]) == 4
assert average([5]) == 5
assert average([-2, 0, 2]) == 0
```

Ở đây:

- `raise ValueError(...)` chủ động báo đầu vào không hợp lệ.
- `assert` kiểm tra hành vi mong đợi trong quá trình kiểm thử.
- Type hints và docstring mô tả cách sử dụng; chúng không tự động kiểm tra dữ liệu đầu vào.

## 2. Gọi hàm từ file khác

Giả sử hai file nằm trong cùng thư mục.

File **`tinh_toan.py`**:

```python
def tinh_tong(numbers):
    total = 0
    for number in numbers:
        total += number
    return total


if __name__ == "__main__":
    print(tinh_tong([1, 2, 3]))
```

File **`main.py`**:

```python
import tinh_toan


def main():
    numbers = [2, 4, 6]
    result = tinh_toan.tinh_tong(numbers)
    print(result)


if __name__ == "__main__":
    main()
```

Các cách nhập tương ứng:

| Cách nhập | Cách gọi |
| --- | --- |
| `import tinh_toan` | `tinh_toan.tinh_tong(numbers)` |
| `import tinh_toan as tt` | `tt.tinh_tong(numbers)` |
| `from tinh_toan import tinh_tong` | `tinh_tong(numbers)` |

Không thêm `.py` trong câu lệnh nhập. Khối `if __name__ == "__main__":` giúp phần chạy trực tiếp không tự thực hiện khi file được nhập như một module ([tài liệu Python về module](https://docs.python.org/3/tutorial/modules.html)).

## 3. Lỗi cú pháp thường gặp với hàm

Các ví dụ dưới đây là những đoạn mã sai độc lập:

| Lỗi | Ví dụ sai | Thông báo thường gặp | Cách sửa |
| --- | --- | --- | --- |
| **Thiếu dấu `:`** | `def f(x)` | `SyntaxError: expected ':'` | Thêm `:` sau dòng mở đầu định nghĩa hàm. |
| **Không thụt lề thân khối** | Dòng sau `def` không được thụt vào. | `IndentationError: expected an indented block ...` | Thụt lề thân hàm, thường dùng 4 dấu cách. |
| **Thụt lề không khớp** | Các câu lệnh cùng khối có mức thụt lề khác nhau. | `IndentationError: unindent does not match any outer indentation level` | Căn lại các dòng cùng khối. |
| **Trộn tab và dấu cách không nhất quán** | Dùng tab và dấu cách làm mức thụt lề bị mâu thuẫn. | `TabError: inconsistent use of tabs and spaces in indentation` | Chuyển toàn bộ thụt lề sang dấu cách. |
| **`return` ngoài hàm** | Viết `return 5` ở cấp ngoài cùng. | `SyntaxError: 'return' outside function` | Đặt trong thân hàm. |
| **Thứ tự tham số không hợp lệ** | `def f(a=1, b):` | `SyntaxError` về tham số không có mặc định đứng sau tham số có mặc định. | Viết `def f(b, a=1):`. |
| **Đối số vị trí sau đối số từ khóa** | `cong(a=2, 3)` | `SyntaxError: positional argument follows keyword argument` | Viết `cong(2, 3)` hoặc `cong(a=2, b=3)`. |

`IndentationError` là một dạng của `SyntaxError`; `TabError` là một dạng của `IndentationError` ([danh sách ngoại lệ chuẩn của Python](https://docs.python.org/3/library/exceptions.html)).

## 4. Lỗi khi chạy liên quan đến hàm

Với các ví dụ gọi hàm bên dưới, giả sử đã định nghĩa:

```python
def cong(a, b):
    return a + b
```

| Ví dụ gây lỗi | Thông báo thường gặp | Cách sửa |
| --- | --- | --- |
| `cong(2)` | `TypeError: cong() missing 1 required positional argument: 'b'` | Truyền đủ đối số hoặc khai báo giá trị mặc định phù hợp. |
| `cong(2, 3, 4)` | `TypeError: cong() takes 2 positional arguments but 3 were given` | Truyền đúng số lượng đối số. |
| `cong(x=2, b=3)` | `TypeError: cong() got an unexpected keyword argument 'x'` | Dùng đúng tên tham số `a`. |
| `cong(2, a=3, b=4)` | `TypeError: cong() got multiple values for argument 'a'` | Không truyền hai giá trị cho cùng một tham số. |
| `cong(2, "3")` | `TypeError: unsupported operand type(s) for +: 'int' and 'str'` | Chuyển đổi hoặc kiểm tra kiểu dữ liệu theo yêu cầu của hàm. |
| Gọi `tinh_tong()` khi tên này chưa được định nghĩa hoặc nhập. | `NameError: name 'tinh_tong' is not defined` | Định nghĩa hoặc nhập hàm trước lúc gọi. |
| Dùng `result + 1` khi `result` là kết quả của hàm chỉ có `print()`. | `TypeError` liên quan đến `NoneType`. | Dùng `return` nếu cần kết quả để tính tiếp. |
| Gọi đệ quy không có điều kiện dừng phù hợp. | `RecursionError: maximum recursion depth exceeded ...` | Thêm trường hợp cơ sở và bảo đảm mỗi lời gọi tiến gần đến nó. |
| `assert cong(2, 3) == 6` | `AssertionError` | Kiểm tra cả kết quả mong đợi và cách cài đặt hàm. |

### Ví dụ điển hình về phạm vi biến

```python
counter = 0

def increment():
    counter = counter + 1
```

Khi gọi `increment()`, Python báo **`UnboundLocalError`**: `counter` được xem là biến cục bộ nhưng bị đọc trước khi được gán.

Có thể truyền giá trị vào và trả kết quả ra:

```python
def increment(counter):
    return counter + 1

counter = 0
counter = increment(counter)
```

Nếu mục đích là gán lại biến toàn cục, cần khai báo `global counter` trong hàm.

## 5. Lỗi khi gọi hàm từ file khác

| Tình huống | Thông báo thường gặp | Cách sửa |
| --- | --- | --- |
| Python không tìm thấy `tinh_toan.py`. | `ModuleNotFoundError: No module named 'tinh_toan'` | Kiểm tra tên file và vị trí module. Với ví dụ cơ bản, để cạnh `main.py`. |
| `from tinh_toan import ham_khong_co` | `ImportError: cannot import name 'ham_khong_co' ...` | Kiểm tra tên hàm trong module. |
| `import tinh_toan` rồi gọi trực tiếp `tinh_tong(...)`. | `NameError: name 'tinh_tong' is not defined` | Gọi `tinh_toan.tinh_tong(...)`. |
| `tinh_toan.ham_khong_co()` | `AttributeError: module 'tinh_toan' has no attribute 'ham_khong_co'` | Kiểm tra tên hàm và đúng module đã nhập. |
| Đặt tên file trùng module khác, chẳng hạn `math.py`. | Có thể gây `AttributeError`, `ImportError` hoặc hành vi ngoài dự kiến. | Đổi sang tên riêng để tránh che khuất module cần dùng. |

## 6. Lỗi logic liên quan đến hàm

| Lỗi logic | Hậu quả | Cách sửa |
| --- | --- | --- |
| Đặt `return` quá sớm trong vòng lặp. | Hàm kết thúc khi chưa xử lý hết dữ liệu. | Đặt sau vòng lặp nếu cần tổng hợp toàn bộ. |
| Dùng `items=[]` làm mặc định rồi thêm phần tử vào đó. | Các lần gọi dùng chung danh sách mặc định. | Dùng `items=None`, tạo danh sách trong hàm. |

### Ví dụ: đặt `return` sai vị trí

```python
# Sai: chỉ cộng phần tử đầu tiên nếu danh sách không rỗng
def total_wrong(numbers):
    total = 0
    for number in numbers:
        total += number
        return total
```

```python
# Đúng: cộng xong toàn bộ rồi mới trả kết quả
def total_correct(numbers):
    total = 0
    for number in numbers:
        total += number
    return total
```

## 7. Cách đọc thông báo lỗi (Traceback)

Ví dụ:

```text
Traceback (most recent call last):
  File "main.py", line 8, in <module>
    result = average([])
  File "tinh_toan.py", line 5, in average
    return total / len(numbers)
ZeroDivisionError: division by zero
```

Đọc theo trình tự:

1. **Dòng cuối:** xác định loại lỗi — ở đây là chia cho 0.
2. **Khung gọi cuối:** tìm câu lệnh trực tiếp gây lỗi trong `tinh_toan.py`.
3. **Các khung phía trên:** lần lại nơi gọi hàm trong `main.py`.
4. **Đối chiếu dữ liệu:** `numbers` rỗng nên `len(numbers)` bằng 0.
5. **Sửa nguyên nhân và kiểm thử lại**, gồm cả trường hợp thông thường và trường hợp biên ([tài liệu Python về xử lý lỗi](https://docs.python.org/3/tutorial/errors.html)).
