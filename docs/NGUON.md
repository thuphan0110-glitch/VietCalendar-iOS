# Dữ liệu đầu vào

Đã đối chiếu lịch sử chia sẻ và năm tệp. Chỉ dùng chúng làm nguồn cho dự án iOS.

- ZIP phát hành cung cấp gói nguồn lồng bên trong, mã Swift, dự án Xcode, thiết kế, bộ ba icon và bảng tháng. Mã iOS cũ là 20000.
- Báo cáo TXT khớp mã SHA-256 của bản APK đầu tiên. Kết quả kiểm thử, quét và chữ ký trong báo cáo chỉ áp dụng cho tệp được ghi trong đó.
- Đọc assets/index.html của ba gói theo thứ tự 20000, 20001, 20002 để so sánh thay đổi. Bản 20001 bỏ dòng múi giờ, bỏ cụm dự phóng và cập nhật tên 30/4. Bản 20002 thêm ngày cuối tháng Chạp và mùng 1 đến mùng 3. Đối chiếu lại với cuộc trò chuyện. Giữ mã lịch của 20002 và giới hạn phần kết nối thiết bị vào WebKit.
- Quy tắc ngày nghỉ được kế thừa theo yêu cầu sản phẩm. Chưa xác minh pháp lý độc lập. Không dùng thay thông báo nghỉ chính thức.

## SHA-256 của tệp gốc

```text
3137cace61c38226088048d483192856e4e26d439ad0326edb15b74e1e11332f  VIET_CALENDAR_2.0.0-release-signed.txt
3d952a58d27676bddbb0b803ebd9802c5614ad3e17d0c501ba9690dbf11f8f52  VIET_CALENDAR_2.0.0_RELEASE.zip
128429eca278a083410857983f9b96609f625c096ee4c860cdc9473b9535ee5e  VIET_CALENDAR_2.0.0-20002-release-signed.apk
fc6d99b36635cc5f20b281edfbf6bb35648732f876d763eadb4c888aea751f55  VIET_CALENDAR_2.0.0-20001-release-signed.apk
742c5066d002a78a4696b8c5381682d9dd7b0cdd4fc3bd73f9a4f568cf49a881  VIET_CALENDAR_2.0.0-release-signed.apk
```
