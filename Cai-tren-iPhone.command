#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
[[ "$(uname -s)" == Darwin ]] || { echo "Cần Mac với Xcode."; exit 1; }
xcodebuild -version
echo '1. Mở dự án để chọn Team và chạy trong Xcode (dễ nhất).'
echo '2. Ký Release, kiểm tra và cài trực tiếp lên iPhone đang kết nối.'
echo '3. Xuất IPA cho iPhone đã đăng ký (cần Apple Developer Program).'
read -r -p 'Chọn 1, 2 hoặc 3 [1]: ' choice
case "$choice" in
  1|'')
    python3 build_web.py && python3 ios/preflight.py || exit 1
    echo 'Chọn VietCalendar → Signing & Capabilities → Team. Chọn iPhone và nhấn ⌘R.'
    open ios/VietCalendar.xcodeproj
    exit 0 ;;
  2) mode=install ;;
  3) mode=ipa ;;
  *) exit 2 ;;
esac
echo 'Chỉ dùng tài khoản đã đăng nhập trong Xcode. Không nhập mật khẩu tại đây.'
read -r -p 'Apple Team ID (10 ký tự): ' DEVELOPMENT_TEAM
read -r -p 'Bundle ID đã chọn trong Xcode [vn.vietcalendar.app]: ' BUNDLE_ID
read -r -p 'UDID lấy từ Xcode → Window → Devices and Simulators → Identifier: ' IPHONE_UDID
echo 'Xcode có thể tạo hoặc cập nhật hồ sơ ký và đăng ký máy khi cài trực tiếp.'
read -r -p 'Cho phép Xcode quản lý hồ sơ qua Apple? [y/N] ' answer
case "$answer" in
  y|Y) export AUTO_PROVISION=1 ;;
  *) export AUTO_PROVISION=0 ;;
esac
export DEVELOPMENT_TEAM BUNDLE_ID IPHONE_UDID
bash build_ios.sh "$mode"
