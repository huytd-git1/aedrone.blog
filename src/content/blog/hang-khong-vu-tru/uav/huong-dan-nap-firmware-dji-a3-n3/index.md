---
title: "Hướng dẫn nạp firmware cho bộ điều khiển bay DJI A3 và N3"
slug: "huong-dan-nap-firmware-dji-a3-n3"
description: "Bản dịch tiếng Việt tài liệu hướng dẫn chuyển đổi và nạp firmware cho các dòng bộ điều khiển bay DJI A3/N3 bằng VMware và DJI Assistant 2."
date: "2026-11-30"
tags:
  - "UAV"
  - "DJI"
  - "Firmware"
cover: "./images/so-do-chuyen-doi-a3-n3.png"
coverAlt: "Các dòng bộ điều khiển bay DJI A3, A3-AG, N3-AG và Agras được hỗ trợ"
draft: false
---

> **Bản dịch tiếng Việt** của tài liệu hướng dẫn flash bộ điều khiển bay DJI A3/N3.
>
> Việc nạp firmware có rủi ro, cần thao tác thận trọng. DJI không chính thức hỗ trợ cách nạp firmware này. Tác giả tài liệu không chịu trách nhiệm đối với thiệt hại kinh tế do nạp firmware thất bại.

Bộ công cụ đi kèm cho phép chuyển đổi bộ điều khiển bay DJI A3/N3 giữa các phiên bản sau:

- **Dòng A3:** A3, A3 Pro, M600, M600 Pro, A3-AG, A3-AG 2.0, MG-1S/P/A. Không hỗ trợ bộ điều khiển bay MG-1P có in chữ `AGRAS PRO`.
- **Dòng N3:** N3, N3-AG, N3-AG 2.0.

![Các dòng bộ điều khiển bay DJI A3, A3-AG, N3-AG và Agras](./images/so-do-chuyen-doi-a3-n3.png)

## Lưu ý trước khi thực hiện

- Đã cố gắng tối ưu quy trình để tăng tỷ lệ thành công nhưng không bảo đảm thành công 100%. DJI không hỗ trợ kỹ thuật đối với bộ điều khiển bay bị lỗi do quy trình này. Việc nạp firmware có thể làm mất bảo hành của thiết bị còn trong thời hạn bảo hành.
- Trong suốt quá trình, cần bảo đảm nguồn cấp cho bộ điều khiển bay, kết nối USB và hoạt động của máy tính đều ổn định; nếu không, rất có thể quá trình nạp sẽ thất bại. Khi gặp vấn đề, có thể liên hệ tác giả, nhưng tác giả không chịu trách nhiệm đối với thiệt hại tài sản do nạp firmware thất bại.

## 1. Chuẩn bị phần mềm

1. Tải và cài đặt phiên bản mới nhất của **VMware Workstation** từ trang chính thức. Theo tài liệu gốc, VMware Workstation không yêu cầu giấy phép trả phí cho mục đích sử dụng cá nhân. Không dùng bản bẻ khóa trên mạng: tác giả ghi nhận các bản bẻ khóa cũ có tỷ lệ kết nối thành công thấp và có thể gây lỗi màn hình xanh. Sau khi cài đặt, mở máy ảo trong tệp đính kèm.
2. Lập trước lộ trình chuyển đổi qua các phiên bản và cài đặt đầy đủ phần mềm cấu hình tương ứng. Ví dụ, để chuyển từ **M600** sang **A3** bản tiêu chuẩn dùng cho quay chụp, cần phần mềm cho M600 là **DJI Assistant 2 Enterprise Series** và phần mềm cho A3 là **DJI Assistant 2 For Autopilot**.
3. Nếu lộ trình có bước hạ xuống **MG-1S** (phiên bản trung gian được giải thích ở mục 4, trường hợp ②), cần thêm **DJI Assistant 2 for MG**. Trung tâm tải xuống trên trang DJI liệt kê các sản phẩm tương thích với từng phần mềm để đối chiếu và cài đặt.

## 2. Chuẩn bị phần cứng

- Chuẩn bị bộ điều khiển bay cần nạp và kết nối các thành phần: bộ điều khiển chính, GPS, IMU ngoài (chỉ cần cho M600 Pro/A3 Pro), PMU và mô-đun LED. Với **N3**, không kết nối thêm IMU và GPS ngoài. Tháo Guidance, thiết bị SDK và mọi ngoại vi không thuộc cấu hình mặc định.
- Nếu thao tác với **M600/M600 Pro**, lấy mô-đun LED ra khỏi giá lắp, vì cổng USB trên giá lắp không phải cổng USB của mô-đun LED.
- Sau khi kết nối, nối tắt cổng **M7** và **M8** của bộ điều khiển bay theo hình trong PDF gốc. Chú ý không nối nhầm cổng **iESC** ngoài cùng bên phải. Sau đó cấp nguồn. Khi các đèn chỉ báo trên các mô-đun đều sáng nhưng mô-đun LED không sáng, bộ điều khiển bay đã vào chế độ nạp firmware bình thường.

![Sơ đồ khái niệm nối tắt M7–M8 trên bộ điều khiển bay DJI A3](./images/noi-tat-m7-m8.png)

*Hình 1. Sơ đồ khái niệm nối tắt M7–M8, không thể hiện vị trí và chân cắm thực tế. Đối chiếu thiết bị trước khi thao tác.*

## 3. Bắt đầu nạp firmware

1. Mở **Snapshot Manager** của máy ảo, chọn loại thao tác cần thực hiện, rồi chọn **“Go To”** (Chuyển đến).

![Minh họa trình tự thao tác trong VMware Snapshot Manager và phần mềm cấu hình](./images/thao-tac-vmware-snapshot.png)

*Hình 2. Minh họa trình tự thao tác trong VMware và phần mềm cấu hình.*

2. Kết nối bộ điều khiển bay đã vào chế độ nạp firmware. Trong cửa sổ bật lên, chọn kết nối thiết bị với máy ảo. Trên giao diện phần mềm cấu hình trong máy ảo, nhấn **“Retry”** (Thử lại).
3. Nếu thanh tiến trình chạy hết rất nhanh rồi báo mất kết nối, bộ điều khiển bay chưa kết nối thành công với máy ảo. Rút và cắm lại thiết bị, rồi chọn lại kết nối với máy ảo trong cửa sổ bật lên.
4. Nếu thanh tiến trình chạy chậm và đều, sau đó báo **“Upgrade failed”** (Nâng cấp thất bại), theo quy trình của tác giả, thao tác nạp firmware đã hoàn tất. Tiếp tục kiểm tra phiên bản thực tế theo bước 4.

## 4. Kiểm tra sau khi nạp

Ngắt nguồn, tháo dây nối tắt **M7–M8** rồi khởi động lại bộ điều khiển bay. Kết nối thiết bị với máy tính vật lý và kiểm tra khả năng nhận diện bằng phần mềm cấu hình tương ứng. Thường có hai trường hợp:

- **① Thiết bị đã chuyển sang phiên bản mục tiêu** và được phần mềm tương ứng nhận diện. Nếu đây là phiên bản cuối cùng mong muốn, chuyển đến bước 5. Nếu đây là phiên bản trung gian trong lộ trình nhiều bước, chẳng hạn MG-1S, quay lại bước 2 để tiếp tục.
- **② Thiết bị chưa chuyển phiên bản:** phần mềm của phiên bản mục tiêu không nhận diện được, còn phần mềm của phiên bản cũ vẫn nhận diện được. Thiết bị vẫn ở phiên bản ban đầu. Trường hợp này thường gặp ở AG 2.0 và một số phiên bản A3 mới hơn.

Với trường hợp ②, quay lại bước 2; tại bước 3 chọn **“MG-1S downgrade”** (Hạ cấp xuống MG-1S) để chuyển thiết bị sang MG-1S. Khi đã chuyển thành công và phần mềm nhận diện được MG-1S, quay lại bước 2 để chuyển tiếp sang phiên bản mục tiêu.

## 5. Hoàn tất

- Sau khi chuyển sang phiên bản mong muốn, firmware thu được bằng cách này thường không phải bản phát hành ổn định mà là phiên bản có độ ổn định thấp hơn. Để sử dụng bình thường, vào trang **“Firmware Upgrade”** (Nâng cấp firmware) trong phần mềm cấu hình và nâng cấp lên phiên bản mới nhất.
- Nếu nâng cấp không thành công, thử các phiên bản khác trong danh sách; tác giả cho biết sẽ có ít nhất một phiên bản nạp thành công. Khi đã nạp được firmware phát hành chính thức, nâng hoặc hạ tiếp đến phiên bản mới nhất hoặc phiên bản mong muốn rồi sử dụng bình thường.
- Quá trình nạp sẽ xóa toàn bộ thông tin lưu trong bộ điều khiển bay. Cần cấu hình lại đầy đủ các tham số theo nhu cầu sử dụng.

## 6. Xử lý khi nạp thất bại

1. Nối dây **M7–M8** như bước 2, cấp nguồn rồi kết nối bộ điều khiển bay với máy tính vật lý. Trong **Device Manager** (Trình quản lý thiết bị), kiểm tra xem có cổng nối tiếp **COM** hay không.
2. Nếu có cổng COM, theo tài liệu, bộ điều khiển bay vẫn còn hoạt động và có thể tiếp tục nạp firmware. Nếu không có cổng COM, tác giả kết luận bộ điều khiển bay đã hỏng.
3. Với các mẫu bán lẻ (danh sách trong bản gốc: A3, N3, A3-AG, A3-AG), có thể thử gửi sửa chữa qua trang chính thức của DJI và xem báo giá. Tài liệu gốc còn khuyên không đề cập việc đã tự nạp firmware khi gửi sửa chữa. Với bộ điều khiển bay tháo từ máy bay nông nghiệp, tác giả khuyên ngừng khắc phục.
