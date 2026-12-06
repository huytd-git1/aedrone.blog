---
title: "Cấu trúc dữ liệu và Iterable – Iterator trong Python"
slug: "cau-truc-du-lieu-va-iterable-iterator-python"
description: "Tổng hợp List, Tuple, Dictionary, Set, các phép toán tập hợp và cơ chế duyệt dữ liệu Iterable – Iterator trong Python."
date: "2026-12-06"
tags:
  - "Python"
  - "Cấu trúc dữ liệu"
  - "Vòng lặp"
  - "Gỡ lỗi"
draft: false
---

Cấu trúc dữ liệu gồm **List, Tuple, Dictionary, Set** và cơ chế duyệt dữ liệu **Iterable – Iterator**. Dưới đây là bản tổng hợp nối tiếp phần trước; các phép toán tập hợp được bổ sung để dễ vận dụng.

## 1. Bảng tổng hợp các cấu trúc dữ liệu

| Đặc điểm | List | Tuple | Dictionary | Set |
| --- | --- | --- | --- | --- |
| Cú pháp | `[1, 2, 3]` | `(1, 2, 3)` | `{"a": 1, "b": 2}` | `{1, 2, 3}` |
| Khởi tạo rỗng | `[]` | `()` | `{}` | `set()` |
| Thay đổi được | Có | Không gán sửa trực tiếp phần tử | Có | Có |
| Thứ tự | Theo vị trí | Theo vị trí | Theo thứ tự thêm khóa | Không có thứ tự vị trí |
| Phần tử trùng | Cho phép | Cho phép | Khóa duy nhất | Không cho phép |
| Truy cập | Chỉ số | Chỉ số | Khóa | Không truy cập bằng chỉ số |
| Khi duyệt bằng `for` | Các phần tử | Các phần tử | Các khóa | Các phần tử |
| Ứng dụng | Danh sách điểm | Tọa độ | Hồ sơ sinh viên | Loại trùng, kiểm tra thuộc tập |

```python
scores = [8, 9, 8]                       # List
point = (3, 4)                           # Tuple
student = {"name": "An", "score": 8}      # Dictionary
unique_scores = {8, 9}                   # Set
```

## 2. Ôn lại List, Tuple và Dictionary

| Cấu trúc | Kiến thức cần nhớ | Thao tác tiêu biểu |
| --- | --- | --- |
| List | Dãy có thứ tự, thay đổi được | `append()`, `extend()`, `insert()`, `remove()`, `pop()`, `sort()` |
| Tuple | Dãy có thứ tự, không gán sửa trực tiếp phần tử | Indexing, slicing, unpacking, `count()`, `index()` |
| Dictionary | Ánh xạ khóa → giá trị | `get()`, `update()`, `pop()`, `keys()`, `values()`, `items()` |

```python
# List
scores = [8, 7, 9]
scores.append(10)
print(scores[-1])          # 10

# Tuple và unpacking
point = (3, 4)
x, y = point

# Dictionary
student = {"name": "An", "score": 8}
student["score"] = 9
print(student.get("age", "Chưa có"))   # Chưa có
```

Điểm liên kết với lec08b: cả ba cấu trúc đều có thể duyệt bằng `for`, dù Dictionary không phải là một dãy truy cập theo vị trí.

## 3. Iterable — đối tượng có thể duyệt

**Iterable là đối tượng có thể cung cấp lần lượt các phần tử**, chẳng hạn khi dùng vòng lặp `for`.

Các ví dụ quen thuộc:

```python
for x in [1, 2, 3]:          # List
    print(x)

for x in (1, 2, 3):          # Tuple
    print(x)

for char in "Python":       # String
    print(char)

for key in {"a": 1, "b": 2}: # Dictionary
    print(key)

for x in {1, 2, 3}:          # Set
    print(x)
```

### Phân biệt Sequence và Iterable

| Khái niệm | Ý nghĩa | Ví dụ |
| --- | --- | --- |
| Sequence | Dãy có thứ tự, hỗ trợ truy cập theo vị trí và lấy độ dài | `list`, `tuple`, `str`, `range` |
| Iterable | Có thể cung cấp các phần tử để duyệt | Các sequence, `dict`, `set`… |

**Mọi sequence đều là iterable; iterable không nhất thiết là sequence.**

Ví dụ, Set có thể duyệt nhưng không truy cập bằng chỉ số:

```python
s = {10, 20, 30}

for value in s:
    print(value)

# s[0]   # TypeError
```

Dictionary truy cập bằng **khóa**. Nếu viết `d[0]`, Python tìm khóa `0`, không tìm phần tử đầu tiên.

## 4. Iterator — đối tượng theo dõi quá trình duyệt

Một iterable cung cấp iterator thông qua `iter()`. Iterator ghi nhớ vị trí đang duyệt và trả về phần tử tiếp theo qua `next()`.

```python
numbers = [10, 20, 30]
it = iter(numbers)

print(next(it))       # 10
print(next(it))       # 20
print(next(it))       # 30
```

Khi hết phần tử:

```python
next(it)              # StopIteration
```

| Thành phần | Vai trò |
| --- | --- |
| `iter(data)` | Lấy iterator để duyệt `data` |
| `next(it)` | Lấy phần tử tiếp theo |
| `StopIteration` | Báo iterator đã hết phần tử |

Một iterator đã hết phần tử không tự quay lại đầu. Với List, có thể tạo iterator mới:

```python
numbers = [10, 20]

it = iter(numbers)
print(list(it))       # [10, 20]
print(list(it))       # []

it = iter(numbers)
print(list(it))       # [10, 20]
```

### Phân biệt Iterable và Iterator

| Đặc điểm | Iterable | Iterator |
| --- | --- | --- |
| Vai trò | Cung cấp cách duyệt dữ liệu | Theo dõi một lần duyệt |
| Dùng với `iter()` | Có | Có; trả về chính iterator đó |
| Dùng trực tiếp với `next()` | Không nhất thiết | Có |
| Ví dụ | `[1, 2, 3]` | `iter([1, 2, 3])` |

```python
numbers = [1, 2, 3]

# next(numbers)       # TypeError
print(next(iter(numbers)))   # 1
```

Lưu ý: iterator không nhất thiết cho biết trước tổng số phần tử và không hỗ trợ truy cập ngẫu nhiên theo chỉ số.

## 5. Vòng lặp `for` hoạt động như thế nào?

Câu lệnh:

```python
for value in data:
    print(value)
```

có thể hiểu tương đương với:

```python
it = iter(data)

while True:
    try:
        value = next(it)
    except StopIteration:
        break

    print(value)
```

Quá trình thực hiện:

1. Lấy iterator từ `data`.
2. Lấy phần tử tiếp theo.
3. Gán phần tử cho biến `value`.
4. Thực hiện thân vòng lặp.
5. Tiếp tục đến khi gặp `StopIteration`.

Với `n` phần tử và vòng lặp chạy hết, iterator nhận **`n` lần lấy thành công và một lần lấy cuối báo hết dữ liệu**.

Vì vậy, `for` không cần truy cập các chỉ số `0, 1, 2, ...` để hoạt động.

## 6. Duyệt Dictionary

Dictionary là iterable. Duyệt trực tiếp Dictionary sẽ nhận các **khóa theo thứ tự thêm khóa**.

```python
d = {"b": 2, "a": 1}

it = iter(d)

print(next(it))       # b
print(next(it))       # a
```

Dictionary không tự sắp xếp khóa theo bảng chữ cái.

**Ba cách duyệt quan trọng:**

| Mục tiêu | Cú pháp |
| --- | --- |
| Duyệt khóa | `for key in d:` |
| Duyệt giá trị | `for value in d.values():` |
| Duyệt cặp khóa–giá trị | `for key, value in d.items():` |

```python
scores = {"An": 8, "Bình": 9}

for name in scores:
    print(name)

for score in scores.values():
    print(score)

for name, score in scores.items():
    print(name, score)
```

Mỗi phần tử do `items()` cung cấp là một tuple:

```python
print(list(scores.items()))
# [('An', 8), ('Bình', 9)]
```

Trong câu lệnh sau, Python giải nén từng tuple vào hai biến:

```python
for name, score in scores.items():
    print(name, score)
```

**Chuyển thành List:**

```python
print(list(scores.keys()))     # ['An', 'Bình']
print(list(scores.values()))   # [8, 9]
print(list(scores.items()))    # [('An', 8), ('Bình', 9)]
```

**Sửa lỗi trong slide lec08b:** phần chuyển các giá trị thành List phải viết `list(d.values())`; slide ghi nhầm thành `list(d.keys())`.

## 7. Set — tập hợp

Set lưu **các phần tử duy nhất**, không có khái niệm vị trí hoặc thứ tự thêm phần tử để truy cập.

```python
s = {1, 2, 2, 3, 3}

print(s)            # Chứa các giá trị 1, 2, 3
print(len(s))       # 3
```

Không nên phụ thuộc vào thứ tự Set được in ra hoặc được duyệt.

### 7.1. Khởi tạo Set

```python
a = {1, 2, 3}
b = set([1, 1, 2, 3])
c = set("banana")
empty = set()
```

Kết quả về mặt phần tử:

```python
# b chứa 1, 2, 3
# c chứa 'b', 'a', 'n'
```

**Phân biệt:**

```python
a = {}          # Dictionary rỗng
b = set()       # Set rỗng
```

### 7.2. Phần tử phải hashable

Set có thể chứa số, chuỗi và tuple gồm các phần tử hashable:

```python
s = {1, "An", (3, 4)}
```

Không thể chứa List hoặc Dictionary:

```python
# s = {[1, 2], [3, 4]}     # TypeError
```

### 7.3. Thêm, xóa và kiểm tra

| Thao tác | Cú pháp | Ý nghĩa |
| --- | --- | --- |
| Thêm một phần tử | `s.add(x)` | Thêm `x`; nếu đã có thì giữ nguyên |
| Thêm nhiều phần tử | `s.update(iterable)` | Thêm các phần tử từ iterable |
| Xóa phần tử | `s.remove(x)` | Báo `KeyError` nếu thiếu |
| Xóa an toàn | `s.discard(x)` | Không báo lỗi nếu thiếu |
| Xóa và lấy một phần tử | `s.pop()` | Không được chọn phần tử theo vị trí |
| Xóa toàn bộ | `s.clear()` | Làm rỗng Set |
| Kiểm tra thuộc tập | `x in s` | Trả về `True` hoặc `False` |
| Đếm phần tử | `len(s)` | Số phần tử duy nhất |

```python
s = {1, 2, 3}

s.add(4)
s.add(2)             # Không thêm bản sao của 2
s.remove(1)
s.discard(100)       # Không gây lỗi

print(2 in s)        # True
print(len(s))        # 3
```

### 7.4. Duyệt Set

```python
subjects = {"Python", "Math", "Physics"}

for subject in subjects:
    print(subject)
```

Nếu cần hiển thị theo thứ tự sắp xếp:

```python
for subject in sorted(subjects):
    print(subject)
```

`sorted(subjects)` trả về một **List đã sắp xếp**.

## 8. Bổ sung: các phép toán tập hợp

Cho:

```python
A = {1, 2, 3}
B = {3, 4, 5}
```

| Phép toán | Cú pháp | Kết quả |
| --- | --- | --- |
| Hợp | `A \| B` | `{1, 2, 3, 4, 5}` |
| Giao | `A & B` | `{3}` |
| Hiệu | `A - B` | `{1, 2}` |
| Hiệu đối xứng | `A ^ B` | `{1, 2, 4, 5}` |
| Tập con | `A <= B` | `False` |
| Tập cha | `A >= B` | `False` |
| Không có phần tử chung | `A.isdisjoint(B)` | `False` |

Ví dụ tìm sinh viên học cả hai môn:

```python
python_students = {"An", "Bình", "Chi"}
math_students = {"Bình", "Chi", "Dũng"}

both = python_students & math_students
only_python = python_students - math_students
all_students = python_students | math_students
```

## 9. Ứng dụng kết hợp

### 9.1. Loại phần tử trùng

```python
numbers = [3, 1, 3, 2, 1]

unique = set(numbers)
print(sorted(unique))       # [1, 2, 3]
```

Chuyển sang Set sẽ loại trùng nhưng **không giữ thứ tự ban đầu**.

Nếu muốn loại trùng và giữ thứ tự xuất hiện đầu tiên:

```python
unique = list(dict.fromkeys(numbers))

print(unique)               # [3, 1, 2]
```

### 9.2. Đếm số ký tự khác nhau

```python
text = "couscous"

characters = set(text)

print(len(characters))      # 4
print(sorted(characters))   # ['c', 'o', 's', 'u']
```

### 9.3. Đếm tần suất và in biểu đồ ký tự

Set trả lời “có những ký tự nào”; Dictionary trả lời thêm “mỗi ký tự xuất hiện bao nhiêu lần”.

```python
def char_counts(text):
    counts = {}

    for char in text:
        counts[char] = counts.get(char, 0) + 1

    return counts


def print_counts(counts):
    for char, count in counts.items():
        print(char, "*" * count)


print_counts(char_counts("abba!"))
```

Kết quả:

```text
a **
b **
! *
```

### 9.4. Tổng hợp dữ liệu lớp học

```python
students = [
    {"id": "SV01", "name": "An", "score": 8.5, "major": "Aerospace"},
    {"id": "SV02", "name": "Bình", "score": 9.0, "major": "Electronics"},
    {"id": "SV03", "name": "Chi", "score": 7.5, "major": "Aerospace"}
]

# List: tập hợp điểm của từng sinh viên
scores = [student["score"] for student in students]

# Set: các ngành xuất hiện, không lặp
majors = {student["major"] for student in students}

# Dictionary: tra cứu sinh viên theo mã
students_by_id = {
    student["id"]: student
    for student in students
}

# Tuple: nhóm hai kết quả
statistics = (min(scores), max(scores))

print(scores)                         # [8.5, 9.0, 7.5]
print(sorted(majors))                  # ['Aerospace', 'Electronics']
print(students_by_id["SV02"]["name"])  # Bình
print(statistics)                     # (7.5, 9.0)
```

Các biểu thức tạo List, Set và Dictionary trong ví dụ là cú pháp **comprehension**, viết gọn quá trình duyệt và tạo dữ liệu.

## 10. Các lỗi cần nhớ

| Lỗi hoặc nhầm lẫn | Giải thích |
| --- | --- |
| `a[len(a)]` | Vượt chỉ số cuối → `IndexError` |
| `t[0] = x` | Không gán sửa phần tử Tuple → `TypeError` |
| `d[key]` khi thiếu khóa | `KeyError`; có thể dùng `get()` |
| `s[0]` | Set không hỗ trợ indexing → `TypeError` |
| `s = {}` | Tạo Dictionary, không tạo Set |
| `s.remove(x)` khi thiếu `x` | `KeyError`; dùng `discard()` nếu cần |
| `next(a)` với `a` là List | List là iterable nhưng không phải iterator |
| `next(it)` khi hết phần tử | `StopIteration` |
| `x in d` | Kiểm tra khóa, không kiểm tra giá trị |
| `list(set(a))` | Loại trùng nhưng không đảm bảo giữ thứ tự |
| Sửa kích thước Dictionary/Set đang duyệt | Có thể gây `RuntimeError` |

**Các ý trọng tâm để ôn tập:**

- **List:** quản lý một dãy dữ liệu có thể thay đổi.
- **Tuple:** biểu diễn một nhóm giá trị cố định.
- **Dictionary:** liên kết khóa với giá trị.
- **Set:** lưu phần tử duy nhất và thực hiện phép toán tập hợp.
- **Iterable:** đối tượng có thể duyệt.
- **Iterator:** đối tượng cung cấp phần tử tiếp theo qua `next()`.
- **`for`:** dùng cơ chế iterator để duyệt đến khi hết dữ liệu.
