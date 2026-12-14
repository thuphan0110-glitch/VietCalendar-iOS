"""Portable checks only. A successful run does not imply an Xcode build."""
import hashlib
import json
import plistlib
import re
import struct
import xml.etree.ElementTree as xml
from pathlib import Path

ios = Path(__file__).resolve().parent
app = ios / "App"
catalog = app / "Assets.xcassets" / "AppIcon.appiconset"
expected = {
    "any": "5d1f2ca46f02ea8dcba948e1ee1e0098375db489f872e0f9ac6786e1b7b5b5b7",
    "dark": "b4024ed9c7d46bb9884d44209fb148637270f2bca0c12644b6a7c6bd63c18524",
    "tinted": "59433da4d5dcc2c2a6384f37604fe5fb9498620068faeb227beb482f63f1dd07",
}
for item in json.loads((catalog / "Contents.json").read_text())["images"]:
    variant = item.get("appearances", [{"value": "any"}])[0]["value"]
    data = (catalog / item["filename"]).read_bytes()
    assert hashlib.sha256(data).hexdigest() == expected.pop(variant)
    assert struct.unpack(">IIBB", data[16:26]) == (1024, 1024, 8, 2)
assert not expected
for layer in ("background", "background_dark", "foreground"):
    xml.parse(ios / "icon_composer_layers" / (layer + ".svg"))
manifest = plistlib.loads((app / "Info.plist").read_bytes())
assert not any(k.endswith("UsageDescription") for k in manifest)
privacy = plistlib.loads((app / "PrivacyInfo.xcprivacy").read_bytes())
assert not privacy["NSPrivacyTracking"] and not privacy["NSPrivacyCollectedDataTypes"]
project = ios / "VietCalendar.xcodeproj"
config = (project / "project.pbxproj").read_text()
definitions = set(re.findall(r"^\s*([A-F0-9]{24})\s*=", config, re.M))
assert definitions == set(re.findall(r"\b[A-F0-9]{24}\b", config))
for ref in xml.parse(next(project.rglob("*.xcscheme"))).iter("BuildableReference"):
    assert ref.attrib["BlueprintIdentifier"] in definitions
for path in re.findall(r"path = ([^;]+); sourceTree = SOURCE_ROOT;", config):
    assert (ios / path).exists(), path
html = (ios.parent / "dist" / "index.html").read_text(encoding="utf8")
assert "messageHandlers.viet.postMessage" in html and "window.vietReply" in html
assert "connect-src 'none'" in html and "frame-src 'none'" in html
print("PASS iOS references, plist, privacy, AppIcon hashes, SVG and bridge markers (static only)")
import base64
assert manifest["CFBundleDisplayName"] == manifest["CFBundleName"] == "Việt Calendar"
assert not list(app.rglob("InfoPlist.strings")), "Check potential override of bundle display name"
assert '<div class="brand-name">VIỆT CALENDAR<small>' in html
assert "VIỆT CALENDAR · 2.0.0" in html and "Việt Calendar" not in html
assert 'Tết Nguyên đán' in html and 'Ngày Giải phóng miền Nam, thống nhất đất nước' in html
assert all(s not in html for s in ("VietAndroid", "dự phóng", "Âm lịch UTC+7"))
assert 'CURRENT_PROJECT_VERSION = 20002' in (ios/"Calendar.xcconfig").read_text()
assert 'MARKETING_VERSION = 2.0.0' in (ios/"Calendar.xcconfig").read_text()
[script] = re.findall(r'<script>(.*?)</script>',html,flags=re.S)
assert "script-src 'sha256-" + base64.b64encode(hashlib.sha256(script.encode()).digest()).decode() + "'" in html
print("PASS Home Screen = Việt Calendar | UI = VIỆT CALENDAR | 2.0.0 (20002) | CSP digest")
