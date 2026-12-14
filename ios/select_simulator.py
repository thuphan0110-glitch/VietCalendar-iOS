"""Select the newest installed iPhone simulator in one requested OS family."""
import json
import re
import subprocess
import sys

major = int(sys.argv[1])
devices = json.loads(subprocess.check_output(
    ["xcrun", "simctl", "list", "devices", "available", "--json"]
))["devices"]
choices = []
for runtime, entries in devices.items():
    match = re.search(r"\.iOS-(\d+)-(\d+)(?:-(\d+))?$", runtime)
    if not match or int(match[1]) != major:
        continue
    for item in entries:
        if item["name"].startswith("iPhone") and item.get("isAvailable"):
            choices.append((int(match[2]), int(match[3] or 0), item["state"] == "Booted",
                            item["name"], item["udid"]))
if not choices:
    sys.exit(f"Install an available iPhone simulator for iOS {major} in Xcode.")
print(max(choices)[-1])
