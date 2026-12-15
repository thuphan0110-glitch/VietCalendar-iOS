# Việt Calendar • iOS 2.0.0 (20002)

**[Việt Calendar 2.0.0 cho iOS • Tải về để cài từ Windows](https://github.com/thuphan0110-glitch/VietCalendar-iOS/releases/tag/ios-2.0.0-20002-r2)**

[Xcode 26.6 trên GitHub Actions](https://github.com/thuphan0110-glitch/VietCalendar-iOS/actions/runs/49425462695) đã tạo bản Release ARM64 cho iPhone và iPad từ iOS 26.0. Tệp **VietCalendar-20002-Unsigned.ipa** chưa được ký Apple. Để cài từ Windows, chọn IPA này trong Sideloadly sau khi đọc [hướng dẫn](docs/KY_TREN_WINDOWS.txt). Không đưa mật khẩu hoặc mã xác thực lên GitHub. Chưa cài thử trên thiết bị thật.

[Kiểm thử iPhone giả lập](https://github.com/thuphan0110-glitch/VietCalendar-iOS/actions/runs/49425459713) đã đạt. Bản Debug hiển thị đúng tiêu đề, chọn được ngày hiện tại và đọc lại đúng dữ liệu đã ghi qua WebKit. [Xem ảnh trên giả lập](qa/iPhone.png).

Xem [báo cáo bản build](qa/BUILD.md), [hướng dẫn build trên đám mây](CLOUD.md) và [tài liệu PDF](docs/VietCalendar-iOS.pdf).

## Chạy bằng Xcode trên máy Mac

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
