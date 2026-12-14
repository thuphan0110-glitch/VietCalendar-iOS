# Hướng dẫn build trên đám mây

Xem [CLOUD.md](CLOUD.md) để chọn GitHub Actions trên Windows hoặc Xcode Cloud của Apple.

# Việt Calendar • iOS 2.0.0 (20002)

**Trạng thái bàn giao ngày 14/12/2026** — Đã tạo tài nguyên lịch ngoại tuyến, mã nguồn Swift, dự án Xcode, công cụ ký và kiểm tra. Chưa có tệp IPA, chữ ký Apple, kết quả biên dịch Xcode hoặc cài đặt iPhone. Gói ZIP không cài trực tiếp được. Đừng đổi đuôi ZIP thành IPA.

## Cách ngắn nhất để chạy trên một iPhone

1. Dùng Mac có Xcode và SDK phù hợp với iOS trên máy. Dự án giữ yêu cầu iOS 26.0 trở lên và hỗ trợ iPhone, iPad như nguồn gốc.
2. Mở **ios/VietCalendar.xcodeproj** sau khi giải nén toàn bộ thư mục. Tài nguyên dist/index.html đã được tạo sẵn. Chọn tài khoản trong Xcode → Settings → Accounts.
3. Chọn target VietCalendar → Signing & Capabilities, bật Automatically manage signing, chọn Team. Dùng Bundle Identifier duy nhất mà bạn sở hữu. Nếu chỉ thử trên máy cá nhân, có thể dùng Personal Team với giới hạn của Apple.
4. Kết nối iPhone, chấp nhận tin cậy và bật Chế độ nhà phát triển nếu iOS yêu cầu. Chọn iPhone làm đích rồi nhấn Command + R. Đợi lịch xuất hiện. Kiểm tra tên dưới biểu tượng khi dùng biểu tượng nhỏ.

Tùy chọn có hướng dẫn trên Mac bằng Terminal tại thư mục này, chạy `bash Cai-tren-iPhone.command`. Xem [Ký và cài đặt](ios/README.md) trước khi dùng chức năng đăng ký thiết bị hoặc xuất IPA. Không đặt chứng chỉ, khóa, mật khẩu hay hồ sơ ký vào mã nguồn.

## Tài liệu và kết quả

- [Sổ tay PDF](docs/VietCalendar-iOS.pdf) gồm cách ký, cài, sử dụng, bảo vệ dữ liệu và xử lý lỗi.
- [Kỹ thuật, quyền riêng tư và kiểm thử](docs/KY_THUAT.md) mô tả cách tái tạo tài nguyên, dữ liệu và các bước còn cần xác minh.
- [Quyền sử dụng](docs/LICENSE_NOTICES.md) ghi chú thành phần và giấy phép cần rà soát trước khi phân phối.
- [Kết quả kiểm tra cục bộ](qa/results.txt) và [ảnh WebKit có mô phỏng cầu nối](qa/Tet.png).
- [Đối chiếu đầu vào](docs/NGUON.md) và [mã băm tệp](SHA256SUMS.txt).

Thay đổi chính so với dự án iOS 20000 gồm tên cài đặt **Việt Calendar**, tên trong giao diện **VIỆT CALENDAR**, ghi chú 30/4, bốn ngày Tết tùy độ dài tháng Chạp và loại bỏ các cụm từ đã bỏ ở bản 20001. Chỉ có một target ứng dụng iOS. Không dùng APK để chạy trên iOS.
