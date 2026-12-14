"""Fail closed for development / registered-device packages. Run on macOS."""
import datetime as dt
from pathlib import Path
import plistlib
import subprocess
import sys
import tempfile

def require(test, msg):
    if not test:
        raise ValueError(msg)

def match(profile_id, actual):
    if profile_id.endswith('*'):
        return actual.startswith(profile_id[:-1])
    return profile_id == actual

def check(info, profile, signed, leaf, team, bundle, udid):
    require(info.get("CFBundleDisplayName") == info.get("CFBundleName") == "Việt Calendar", "Tên cài đặt sai")
    require(info.get("CFBundleIdentifier") == bundle, "Bundle ID sai")
    require(info.get("CFBundleVersion") == "20002" and info.get("CFBundleShortVersionString") == "2.0.0", "Sai phiên bản")
    require(info.get("CFBundleSupportedPlatforms") == ["iPhoneOS"] and 1 in info.get("UIDeviceFamily",[]), "Cần bản iPhoneOS")
    require(profile["ExpirationDate"] > dt.datetime.now(dt.timezone.utc).replace(tzinfo=None), "Profile hết hạn")
    require("iOS" in profile["Platform"], "Sai nền tảng")
    require(team in profile["TeamIdentifier"] and signed.get("com.apple.developer.team-identifier") == team,
            "Sai Apple Team")
    app_id = signed["application-identifier"]
    allow = profile["Entitlements"]
    require(any(app_id == prefix+"."+bundle for prefix in profile["ApplicationIdentifierPrefix"])
            and match(allow["application-identifier"], app_id), "App ID không khớp profile")
    require(not signed.get("get-task-allow") or allow.get("get-task-allow"), "Quyền gỡ lỗi không hợp lệ")
    require(leaf in profile["DeveloperCertificates"], "Chứng chỉ không nằm trong profile")
    require(udid and udid.upper() in {x.upper() for x in profile.get("ProvisionedDevices",[])},
            "Profile không cho phép UDID này. Bản App Store không cài trực tiếp được.")

def verify(app, team, bundle, udid):
    app = Path(app).resolve()
    def run(*args):
        return subprocess.check_output([str(a) for a in args])
    run("codesign","--verify","--deep","--strict","--verbose=2","-R=anchor apple generic",app)
    info = plistlib.loads((app/"Info.plist").read_bytes())
    profile = plistlib.loads(run("security","cms","-D","-i",app/"embedded.mobileprovision"))
    signed = plistlib.loads(run("codesign","-d","--entitlements",":-",app))
    with tempfile.TemporaryDirectory() as tmp:
        prefix = Path(tmp)/"identity"
        run("codesign","-d","--extract-certificates="+str(prefix),app)
        cert = Path(str(prefix)+"0")
        run("openssl","x509","-inform","DER","-in",cert,"-checkend","0","-noout")
        check(info,profile,signed,cert.read_bytes(),team,bundle,udid)
    root = Path(__file__).resolve().parents[1]
    require((app/"index.html").read_bytes() == (root/"dist/index.html").read_bytes(), "Sai tài nguyên lịch")
    for file in ["PrivacyInfo.xcprivacy","Assets.car"]:
        require((app/file).stat().st_size>0,"Thiếu "+file)
    print("PASS codesign, Apple Team, App ID, certificate, profile, UDID and resources.")
    print("Profile expires (UTC)",profile["ExpirationDate"])
    print("Cần xác minh cài đặt và mở ứng dụng trên iPhone.")

if __name__=="__main__":
    if len(sys.argv)!=5: sys.exit("check_signing.py APP TEAM_ID BUNDLE_ID IPHONE_UDID")
    try: verify(*sys.argv[1:])
    except (ValueError,KeyError,OSError,subprocess.CalledProcessError) as error:
        sys.exit("Dừng kiểm tra chữ ký: "+str(error))
