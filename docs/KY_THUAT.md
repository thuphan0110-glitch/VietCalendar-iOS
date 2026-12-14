# Hồ sơ kỹ thuật và kiểm thử iOS 2.0.0 (20002)

## Tái tạo bản iOS

Chạy tại thư mục gốc trên máy Mac có Xcode. Dự án dùng Swift 5 mode, iOS 26.0+, không dùng CocoaPods, Swift Package hay máy chủ cục bộ. Python 3.9+ dùng thư viện chuẩn để tạo tài nguyên. Nếu chỉ mở dự án, tài nguyên đã nằm trong dist.

```sh
python3 build_web.py
python3 ios/preflight.py
open ios/VietCalendar.xcodeproj
bash build_ios.sh simulator
IOS_MAJOR=26 bash build_ios.sh smoke
# Nếu đã cài runtime tương thích
IOS_MAJOR=27 bash build_ios.sh smoke
```

Sau khi sửa JS, CSS, bảng tháng, logo hoặc template, luôn chạy lại hai lệnh đầu trước khi dùng Xcode. Script build_ios.sh tự làm bước này. Tệp dist/index.html là tài nguyên nội bộ cần WebKit và cầu nối Swift. Thay đổi thủ công có thể làm hỏng mã băm CSP. Không dùng nó như một ứng dụng độc lập. Xem ios/README.md về ký.

## Kiến trúc

| Đường dẫn | Chức năng |
|---|---|
| ios/App/Info.plist | CFBundleDisplayName và CFBundleName cùng là Việt Calendar. CFBundleExecutable dùng EXECUTABLE_NAME. |
| ios/Calendar.xcconfig | PRODUCT_NAME VietCalendar, Bundle ID mặc định vn.vietcalendar.app, 2.0.0, build 20002, Automatic Signing. |
| ios/App/Application.swift | Khởi tạo scene, che cửa sổ khi rời trạng thái active, làm mới khi quay lại. |
| ios/App/CalendarController.swift | WKWebView giới hạn ở index.html, vùng an toàn và bàn phím, Dynamic Type 15–26 px, hộp xác nhận UIKit, Files và chia sẻ. |
| ios/App/EventStore.swift | Actor tuần tự hóa thao tác đọc ghi, NSFileCoordinator khi nhập tài liệu, xuất qua thư mục tạm riêng. |
| index.template.html, style.css, brand/ | Tiêu đề VIỆT CALENDAR, bố cục và nhận diện. Icon cài đặt nằm trong Assets.xcassets, có ba biến thể 1024 px. |
| core.js, lunar_months.json | 2.523 hàng gồm ngày bắt đầu tính từ 01/01/1970, năm, tháng âm, cờ nhuận và số ngày. Tìm kiếm nhị phân khi đổi dương sang âm. |
| app.js, agenda.js, backup.js | Cuộn tháng, đánh dấu, lọc, giao diện, nhập và xuất dữ liệu. |
| repository.js, platform.js | Kiểm tra dữ liệu, so sánh với ảnh chụp lần đọc trước, gửi yêu cầu cho Swift. |
| ios/preflight.py, ios/check_signing.py | Kiểm tra tài nguyên trước build và đối chiếu chữ ký sau khi build trên Mac. |

Cầu nối chỉ nhận khung chính đúng URL nội bộ. Gói tin có id, op, data. Năm thao tác là load, save, import, export, haptic. Kết quả đi qua vietReply với đối số tách rời. Tải lại trang làm mất hiệu lực phản hồi cũ. CSP giới hạn script bằng SHA-256 và chặn mạng, iframe, object. Giao diện dùng textContent khi đưa ghi chú lên trang. Mã thử simulator chỉ chạy trong Debug trên máy ảo với cờ --calendar-smoke, dùng vùng dữ liệu thử riêng.

## Cấu trúc và quy tắc dữ liệu

Ví dụ tệp hợp lệ cho một sự kiện lặp theo âm lịch.

```json
{"schema":1,"events":[{"id":"mau-01","title":"Ngày giỗ","note":"Về quê","type":"lunar","y":2026,"m":3,"d":10,"leap":false,"repeat":true,"policy":"skip","leapPolicy":"exact","color":"#7C3AED","exceptions":[],"created":"","updated":""}]}
```

- Tệp UTF-8 tối đa 25 MiB và 10.000 mục. Mã id duy nhất, tối đa 100 đơn vị mã UTF-16. Tiêu đề tối đa 200, ghi chú 20.000. Bảng màu nằm trong Core.colors. created và updated lưu chuỗi thời gian. Không nhập lại tệp đã bị sửa sai cấu trúc.
- type là solar hoặc lunar. Ngày gốc phải quy đổi vào 01/01/1900–31/12/2100. Có thể gặp năm âm 1899 ở đầu phạm vi. leap chỉ áp dụng cho tháng âm nhuận. repeat bật lặp hằng năm. exceptions loại các năm theo loại lịch của sự kiện.
- policy có skip, last và next. Với 29/2 có thể bỏ qua, chuyển sang 28/2 hoặc 1/3. Với ngày 30 âm gặp tháng thiếu, chọn bỏ hoặc lấy ngày cuối. leapPolicy gồm exact, normal và prefer cho các năm sau.
- Dùng Asia/Ho_Chi_Minh để xác định hôm nay. Tết có bốn ngày theo quy ước của dự án. Các ngày cố định khác gồm 1/1, 10/3 âm, 30/4, 1/5, 2/9 từ 2021, 24/11 từ 2026 và 27/7 từ 2027. Không suy ra lịch nghỉ bù. Dữ liệu thiên văn có sẵn theo UTC+7, không tái dựng biến động múi giờ lịch sử.
- Khi nâng cấp, giữ Team và Bundle ID. Nếu thay schema, viết bộ chuyển đổi có kiểm thử với bản sao dữ liệu phiên bản cũ, tránh ghi đè khi chưa đọc được.

## Quyền riêng tư

Ứng dụng lưu đánh dấu tại Application Support/events.json bằng ghi nguyên tử và Data Protection complete. Tùy chọn giao diện dùng kho WebKit. iOS có thể sao lưu dữ liệu theo thiết lập của chủ máy. Không có tài khoản ứng dụng, quảng cáo, theo dõi, truyền sự kiện lên máy chủ hay truy cập Danh bạ, vị trí hoặc Lịch hệ thống. File JSON xuất là văn bản không mã hóa. Chỉ chia sẻ đến nơi đáng tin cậy. Khi kết thúc chia sẻ, ứng dụng cố xóa bản tạm. Nếu ứng dụng bị dừng giữa chừng, bản tạm có thể còn lại đến khi hệ thống dọn dẹp. Xóa từng mục hoặc xóa ứng dụng để xóa dữ liệu cục bộ, dọn riêng tệp đã xuất và bản sao lưu. Không có dịch vụ phục hồi từ xa.

PrivacyInfo.xcprivacy khai báo không theo dõi và không thu thập dữ liệu. Trước khi phân phối công khai, rà soát Privacy Report trong Organizer theo SDK thực, khai báo App Privacy, quyền sử dụng dữ liệu và hình ảnh, URL chính sách, thông tin chủ ứng dụng và hỗ trợ. Chưa nộp App Store hay TestFlight.

## Kiểm thử và bàn giao

Để tái hiện nhóm thử đa nền tảng, cài Node.js, Swift, Python 3 và Playwright Python với WebKit. Môi trường kiểm tra đã dùng Swift 6.2, Playwright 1.62.0 và WebKit 26.5. Từ thư mục gốc chạy các lệnh sau. Chỉ bước kiểm tra bổ sung này cần Node và Playwright.

```sh
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install playwright==1.62.0
python3 -m playwright install webkit
bash tests/check.sh
```

Xem qa/results.txt cho kết quả. Các kiểm tra tính nhất quán bao phủ bảng ngày và thuật toán của dự án. Chúng không phải xác minh thiên văn độc lập cho mọi ngày. Việc phân tích cú pháp Swift không xác nhận kiểu với UIKit. Phép thử lưu trữ chạy trong thư mục tạm bằng Swift trên Linux, không đo Data Protection iOS. WebKit dùng bộ mô phỏng phản hồi, không chạy Files hay Share Sheet thật. Mẫu kiểm tra hồ sơ ký là dữ liệu giả lập. Không có bằng chứng ký Apple trong gói này.

## Kiểm tra lại trên Apple

1. Xem kết quả đã thực hiện tại qa/BUILD.md. Khi thay đổi ứng dụng, build lại Debug và Release trong Xcode. Chạy smoke cho phiên bản iOS có runtime. Kết quả mong đợi là build/ios/smoke.txt và smoke.png. Gói simulator không chạy trên iPhone.
2. Kiểm tra biểu tượng thường, tối, phủ màu. Kiểm tra tên dưới biểu tượng, tên tiêu đề và hộp thoại. Xoay máy, thử bàn phím, VoiceOver, cỡ chữ lớn, iPad đa nhiệm.
3. Đối chiếu 09/02/2024 (30 Chạp) và 16/02/2026 (29 Chạp) cùng ba ngày tiếp theo. Chọn 30/4 và xem ghi chú. Thử chuyển ngày lúc nửa đêm theo giờ Việt Nam.
4. Thêm, sửa, bỏ một lần và xóa cả chuỗi. Đóng hẳn, mở lại và khởi động lại máy. Kiểm tra sao lưu, nhập, hợp nhất, hủy và từ chối tệp sai. Thử khi khóa máy, gần đầy bộ nhớ và sau nâng cấp.
5. Ký với Team hợp lệ. Kiểm tra UDID, mã băm IPA nếu có, cài mới, khởi chạy ngoại tuyến rồi cài đè sau khi sao lưu. Ghi lại thiết bị, phiên bản iOS, Xcode, kết quả và hạn profile. Không công khai dữ liệu cá nhân, UDID hay thông tin ký.
