#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
[[ "$(uname -s)" == Darwin ]] || { echo "macOS and Xcode required" >&2; exit 1; }
mode="${1:-simulator}"
out="$PWD/build/ios"
app="VietCalendar-iOS-2.0.0-20002"
mkdir -p "$out"
xcodebuild -version
python3 build_web.py
test -s dist/index.html
python3 ios/preflight.py
plutil -lint ios/App/Info.plist ios/App/PrivacyInfo.xcprivacy
common=(-project ios/VietCalendar.xcodeproj -scheme VietCalendar -derivedDataPath "$out/derived")
bundle="${BUNDLE_ID:-vn.vietcalendar.app}"
if [[ "$mode" == smoke ]]; then bundle="$bundle.smoke"; fi
common+=("PRODUCT_BUNDLE_IDENTIFIER=$bundle")
case "$mode" in
  simulator|smoke)
    destination="generic/platform=iOS Simulator"
    if [[ "$mode" == smoke ]]; then
      udid="$(python3 ios/select_simulator.py "${IOS_MAJOR:-26}")"
      destination="platform=iOS Simulator,id=$udid"
      xcrun simctl bootstatus "$udid" -b
    fi
    xcodebuild "${common[@]}" -configuration Debug -destination "$destination" build
    product="$out/derived/Build/Products/Debug-iphonesimulator/VietCalendar.app"
    cmp dist/index.html "$product/index.html"
    test -s "$product/PrivacyInfo.xcprivacy"
    test -s "$product/Assets.car"
    ditto -c -k --keepParent "$product" "$out/$app-simulator.zip"
    if [[ "$mode" == smoke ]]; then
      xcrun simctl install "$udid" "$product"
      container="$(xcrun simctl get_app_container "$udid" "$bundle" data)"
      marker="$container/tmp/calendar-smoke-ok"
      [[ -n "$container" && -d "$container/tmp" ]]
      # Only inspect the marker from this particular run.
      : > "$marker"
      xcrun simctl launch --terminate-running-process "$udid" "$bundle" --calendar-smoke
      for ((i=0; i<150; i++)); do
        if [[ -f "$marker" ]] && grep -qx PASS "$marker"; then
          xcrun simctl io "$udid" screenshot "$out/smoke.png"
          echo "PASS DOM, selection, JS load, sandbox write/read | $udid" | tee "$out/smoke.txt"
          exit 0
        fi
        if grep -q "^FAIL" "$marker" 2>/dev/null; then cat "$marker" >&2; break; fi
        sleep 1
      done
      xcrun simctl io "$udid" screenshot "$out/smoke.png" || true
      echo "No success marker from simulator" >&2
      exit 1
    fi
    ;;

  install|ipa)
    : "${DEVELOPMENT_TEAM:?Thiếu Team ID của Apple}"
    : "${IPHONE_UDID:?Thiếu UDID của iPhone đích}"
    [[ "$DEVELOPMENT_TEAM" =~ ^[A-Z0-9]{10}$ && "$IPHONE_UDID" =~ ^[A-Fa-f0-9-]{24,40}$ ]] || {
      echo "Kiểm tra Team ID và UDID của iPhone." >&2; exit 2; }
    [[ "$bundle" =~ ^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+$ ]] || exit 2
    signed=("${common[@]}" -configuration Release "DEVELOPMENT_TEAM=$DEVELOPMENT_TEAM"
            CODE_SIGN_STYLE=Automatic CODE_SIGNING_ALLOWED=YES CODE_SIGNING_REQUIRED=YES)
    if [[ "${AUTO_PROVISION:-0}" == 1 ]]; then
      signed+=(-allowProvisioningUpdates)
      if [[ "$mode" == install ]]; then signed+=(-allowProvisioningDeviceRegistration); fi
    fi
    verify() {
      python3 ios/check_signing.py "$1" "$DEVELOPMENT_TEAM" "$bundle" "$IPHONE_UDID"
    }
    if [[ "$mode" == install ]]; then
      xcodebuild "${signed[@]}" -destination "platform=iOS,id=$IPHONE_UDID" build
      product="$out/derived/Build/Products/Release-iphoneos/VietCalendar.app"
      verify "$product"
      xcrun devicectl device install app --device "$IPHONE_UDID" "$product"
      xcrun devicectl device process launch --device "$IPHONE_UDID" "$bundle"
      echo "Đã gửi lệnh mở. Kiểm tra tên và giao diện trên iPhone."
      exit 0
    fi
    target="$(mktemp -d "$out/export.XXXXXXXX")"
    archive="$target/$app.xcarchive"
    xcodebuild "${signed[@]}" -destination 'generic/platform=iOS' -archivePath "$archive" archive
    verify "$archive/Products/Applications/VietCalendar.app"
    python3 - "$target/ExportOptions.plist" "$DEVELOPMENT_TEAM" <<'PLIST'
import plistlib, sys
with open(sys.argv[1], "wb") as f:
    plistlib.dump(dict(method="release-testing", destination="export",
                      teamID=sys.argv[2], signingStyle="automatic", thinning="<none>",
                      manageAppVersionAndBuildNumber=False, stripSwiftSymbols=True),f)
PLIST
    opts=(-exportArchive -archivePath "$archive" -exportPath "$target/ipa" -exportOptionsPlist "$target/ExportOptions.plist")
    if [[ "${AUTO_PROVISION:-0}" == 1 ]]; then opts+=(-allowProvisioningUpdates); fi
    xcodebuild "${opts[@]}"
    ipas=("$target/ipa/"*.ipa)
    [[ "${#ipas[@]}" == 1 && -s "${ipas[0]}" ]]
    unzip -tq "${ipas[0]}"
    ditto -x -k "${ipas[0]}" "$target/check"
    verify "$target/check/Payload/VietCalendar.app"
    cp "${ipas[0]}" "$target/$app.ipa"
    shasum -a 256 "$target/$app.ipa" | tee "$target/SHA256.txt"
    echo "IPA đã kiểm tra cho UDID đã chọn: $target/$app.ipa"
    ;;
  *) echo "Usage: bash build_ios.sh simulator|smoke|install|ipa" >&2; exit 2 ;;
esac
