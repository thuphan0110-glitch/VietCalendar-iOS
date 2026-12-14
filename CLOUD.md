# Việt Calendar trên máy Mac đám mây

Gói nguồn này đã tách sẵn dự án để dùng trực tiếp trong Git. Giữ cả thư mục .github và đặt các tệp ở gốc kho. Không đưa mật khẩu Apple, khóa ký, mã xác minh hoặc dữ liệu cá nhân vào kho. Xem [lần build iOS bằng Xcode trên GitHub Actions](https://github.com/thuphan0110-glitch/VietCalendar-iOS/actions/runs/49251679504).

## GitHub Actions từ Windows

Có thể sử dụng kho sẵn có hoặc dùng GitHub Desktop để đưa nội dung đã giải nén vào kho của bạn. Trong kho phải có .github/workflows/build-ios.yml và ios/VietCalendar.xcodeproj. Kiểm tra quyền truy cập và hạn mức macOS của kho trước khi chạy. Chỉ chạy khi bạn chấp nhận mức sử dụng tương ứng. Thời gian tối đa mỗi lượt là 10 phút. Workflow không chạy tự động khi đẩy mã.

Chọn Actions → Viet Calendar - Tao IPA cho iPhone → Run workflow. Bật use_macos15 để chọn macOS 15 với Xcode 26, hoặc giữ mặc định macOS 26. Nếu máy Apple Silicon phải chờ lâu, có thể bật use_intel để chạy trên macOS 26 Intel. Đích biên dịch cho iPhone vẫn là arm64. Bật simulator để cài và chạy thử trên iPhone ảo sau khi đã lưu IPA. Máy ảo sẽ chuẩn bị tài nguyên, chạy thử thuật toán, biên dịch bản iPhone arm64 bằng Xcode và đối chiếu gói ứng dụng. Nếu thành công, tải VietCalendar-iPhone trong Artifacts. Giải nén để lấy VietCalendar-20002-Unsigned.ipa. Tệp này cần ký bằng tài khoản Apple trước khi cài. Hướng dẫn Windows về Sideloadly nằm trong docs/KY_TREN_WINDOWS.txt. Sideloadly là công cụ bên thứ ba. Không nhập thông tin Apple vào GitHub.

## Xcode Cloud của Apple

Theo hướng dẫn của Apple, lần cấu hình đầu tiên cần Xcode trên máy Mac, tài khoản thuộc Apple Developer Program, quyền truy cập kho Git và App Store Connect. Nếu dự án đã liên kết Xcode Cloud, có thể chạy quy trình hiện có từ App Store Connect. Không cần cài lại ChatGPT.

1. Mở ios/VietCalendar.xcodeproj trong Xcode hỗ trợ iOS 26 trở lên. Chọn target VietCalendar, chọn đúng Team và Bundle Identifier thuộc Team trong Signing & Capabilities. Dùng Automatic Signing. Định danh mặc định vn.vietcalendar.app chưa được xác nhận quyền sở hữu. Đặt cùng định danh ở cả hai cấu hình. Nếu đổi định danh, truyền BUNDLE_ID khi chạy script cục bộ.
2. Lưu thay đổi vào kho riêng tư. Trong Xcode bắt đầu thiết lập Xcode Cloud, kết nối kho cho sản phẩm và chọn scheme chia sẻ VietCalendar. Dùng Archive cho iOS và cấu hình Release. Tệp ios/ci_scripts/ci_post_clone.sh sẽ tạo và kiểm tra tài nguyên sau khi lấy mã nguồn. Đặt quyền thực thi trong Git nếu cần bằng git update-index --chmod=+x ios/ci_scripts/ci_post_clone.sh.
3. Chọn bản Xcode có SDK iOS 26 trở lên. Cấu hình ký theo Team trong Xcode Cloud. Dịch vụ có thể thay đổi số build khi tạo archive. Để thử qua TestFlight, chủ tài khoản cần cấu hình phân phối và người thử trong App Store Connect riêng. Không có quy trình tự động phát hành hoặc mời người thử trong gói này.
4. Kiểm tra kết quả Archive, trạng thái xử lý của Apple và thử cài trên iPhone đích. Đối chiếu tên dưới biểu tượng Việt Calendar và tiêu đề VIỆT CALENDAR, sau đó thử tạo, xuất và nhập đánh dấu. Chỉ đánh dấu hoàn tất khi đã mở được trên máy thực.

Tài liệu của Apple
- https://developer.apple.com/documentation/xcode/configuring-your-first-xcode-cloud-workflow
- https://developer.apple.com/documentation/xcode/writing-custom-build-scripts

## Kiểm tra riêng bằng giả lập

Nếu bước giả lập vượt giới hạn 10 phút, chọn Actions → Verify iPhone simulator launch separately → Run workflow. Quy trình này dùng máy macOS 26 Intel tiêu chuẩn trong tối đa 18 phút. Nó kiểm tra ứng dụng ở chế độ Debug và không tạo IPA mới.
