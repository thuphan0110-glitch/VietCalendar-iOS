# Ký, cài đặt và xuất IPA trên Mac

## Chuẩn bị

Giải nén nguyên thư mục. Chọn Xcode ổn định có SDK iOS 26 hoặc mới hơn, tương thích với iPhone. Chạy Xcode lần đầu để cài các thành phần. Kiểm tra bằng các lệnh sau từ thư mục gốc.

```sh
xcodebuild -version
xcrun --sdk iphoneos --show-sdk-version
python3 --version
security find-identity -v -p codesigning
```

Nếu dùng nhiều Xcode, chọn Command Line Tools trong Xcode → Settings → Locations. Trên bản Xcode chưa có nền tảng iOS, cài iOS trong Settings → Components. Không tải khóa từ nguồn lạ. Xcode cần mạng khi tạo hoặc gia hạn hồ sơ với Apple.

## Tài khoản cá nhân và chạy trực tiếp

- Trong Xcode → Settings → Accounts, thêm Apple Account của bạn. Nếu cần, vào Manage Certificates và tạo Apple Development. Khóa riêng ở Keychain của Mac.
- Mở VietCalendar.xcodeproj. Chọn biểu tượng dự án → TARGETS → VietCalendar → Signing & Capabilities → All. Bật Automatically manage signing, chọn Team. Personal Team dùng được để thử cá nhân theo giới hạn Apple, thường phải ký lại sau 7 ngày. Không dùng Personal Team cho quy trình xuất IPA phân phối.
- Nếu định danh mặc định vn.vietcalendar.app đã có chủ, thay ở trường Bundle Identifier của **cả Debug và Release**. Giữ nguyên cùng Team và Bundle ID cho lần cập nhật. Đổi Bundle ID tạo vùng dữ liệu khác. Để nguyên PRODUCT_NAME = VietCalendar.
- Kết nối iPhone đã mở khóa, xác nhận tin cậy. Sau khi ghép đôi, bật Cài đặt → Quyền riêng tư & Bảo mật → Chế độ nhà phát triển nếu được yêu cầu. Khởi động lại và xác nhận trên máy. Chọn máy trong Xcode và chạy Product → Run. Nếu iOS hỏi xác thực nhà phát triển, chỉ tin cậy tài khoản của bạn.
- Kiểm tra màn hình chính ở chế độ biểu tượng nhỏ có nhãn. Chế độ biểu tượng lớn của iOS có thể ẩn tên và hệ thống có thể rút gọn nhãn tùy màn hình. Mở ứng dụng và đối chiếu tên trên đầu trang.

## Tự động hóa bản Release

Chạy `bash Cai-tren-iPhone.command` từ thư mục gốc hoặc dùng các lệnh sau trong Terminal. Thay các giá trị ví dụ. Lấy Identifier của iPhone trong Window → Devices and Simulators, không dùng serial hoặc mã máy giả lập. Chọn đúng Team ID trong tài khoản Apple Developer. Biến BUNDLE_ID ghi đè cấu hình dự án khi dùng script.

```sh
export DEVELOPMENT_TEAM='TEAMIDCUABAN'
export BUNDLE_ID='vn.vietcalendar.app'
export IPHONE_UDID='UDID_CUA_IPHONE'
bash build_ios.sh install
```

Chế độ install biên dịch Release theo iPhone đích, kiểm tra gói .app, cài và yêu cầu mở bằng devicectl. Mặc định dùng hồ sơ đã có. Nếu bạn muốn Xcode tự liên hệ Apple để quản lý hồ sơ và đăng ký thiết bị, đặt `export AUTO_PROVISION=1` trước lệnh trên. Đăng ký có thể dùng hạn mức thiết bị của Team.

## IPA cho thiết bị đã đăng ký

Dùng Apple Developer Program còn hiệu lực, App ID tương ứng, quyền ký và chứng chỉ có khóa riêng trong Keychain. Đăng ký UDID với Team trước. Cần profile phát triển cho archive tự động và hồ sơ phân phối cho thiết bị đích khi xuất. Đặt ba biến trên, sau đó chạy một trong hai lệnh tương ứng.

```sh
bash build_ios.sh ipa
# Hoặc cho phép Xcode quản lý provisioning với Apple
AUTO_PROVISION=1 bash build_ios.sh ipa
```

Script dùng phương thức release-testing (Ad Hoc), đích export, không tải lên App Store. Chỉ dùng tệp **VietCalendar-iOS-2.0.0-20002.ipa** ở thư mục build/ios/export.XXXXXXXX/ được in sau khi kiểm tra thành công. Nếu lệnh lỗi, mọi tệp trung gian trong thư mục này đều chưa nghiệm thu. Đối chiếu mã SHA-256. Cài qua Apple Configurator trên Mac hoặc cửa sổ Devices and Simulators của Xcode. Không mở trực tiếp từ Tệp trên iPhone. Không gửi IPA cho máy nằm ngoài hồ sơ. Giữ riêng các thư mục build, archive, dSYM và log.

Công cụ ios/check_signing.py gọi codesign, security và openssl trên Mac để kiểm tra tính toàn vẹn, yêu cầu chuỗi chứng chỉ Apple, profile, thời hạn, chứng chỉ ký, Team, App ID, UDID và tài nguyên. Nó áp dụng cho hai chế độ install và ipa. Chạy bằng nút Run của Xcode sử dụng cơ chế kiểm tra của Xcode. Không cách kiểm tra tĩnh nào thay thế được việc mở trên iPhone. Thiết bị còn có thể từ chối do chứng chỉ bị thu hồi, chính sách quản trị, phiên bản iOS hoặc trạng thái tin cậy.

## Chẩn đoán

| Thông báo hoặc hiện tượng | Hướng xử lý |
|---|---|
| Signing requires a development team | Chọn Team và tài khoản cho đúng target. |
| Failed to register bundle identifier | Chọn định danh duy nhất thuộc tài khoản của bạn. |
| No profiles / device not included | Đăng ký đúng UDID và tạo lại hồ sơ rồi ký lại. |
| Unable to verify integrity | Kiểm tra lại hạn, trạng thái thu hồi và danh sách thiết bị. Xuất lại từ archive tin cậy. |
| Developer Mode disabled | Ghép đôi với Xcode rồi bật chế độ phát triển trên thiết bị thử. |
| Ineligible destination | Đối chiếu iOS 26+, Xcode và nền tảng iOS đã cài. |
| Cài đè không thành công | Xuất JSON từ bản cũ trước. Đối chiếu Team và Bundle ID, tránh gỡ vội. |
| Thiếu index.html | Chạy python3 build_web.py từ thư mục gốc, kiểm tra đường dẫn ../dist của dự án. |
| Tên hiển thị cũ | Kiểm tra plist trong sản phẩm thực, cấu hình ghi đè, bản đã cài và số build. |

## Tài liệu Apple

- [Xcode và yêu cầu hệ thống](https://developer.apple.com/support/xcode/)
- [So sánh loại tài khoản và giới hạn Personal Team](https://developer.apple.com/support/compare-memberships/)
- [Chạy trên thiết bị hoặc simulator](https://developer.apple.com/documentation/xcode/running-your-app-in-simulator-or-on-a-device)
- [Phân phối cho thiết bị đã đăng ký](https://developer.apple.com/documentation/xcode/distributing-your-app-to-registered-devices)
- [CFBundleDisplayName](https://developer.apple.com/documentation/bundleresources/information-property-list/cfbundledisplayname)
