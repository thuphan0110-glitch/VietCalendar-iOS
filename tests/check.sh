#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 build_web.py
python3 ios/preflight.py
bash -n build_ios.sh
bash -n Cai-tren-iPhone.command
python3 -B tests/signing.py
node test_core.cjs
node tests/calendar_qa.cjs
swiftc -frontend -parse -target arm64-apple-ios26.0 ios/App/*.swift
swiftc -frontend -parse -D DEBUG -target arm64-apple-ios26.0-simulator ios/App/*.swift
echo "PASS Swift syntax for iOS device + debug simulator, without SDK type checking"
dir="$(mktemp -d)"
trap 'rm -f "$dir/StoreTest"; rmdir "$dir"' EXIT
swiftc -D STORE_TEST ios/App/EventStore.swift tests/StoreTest.swift -o "$dir/StoreTest"
"$dir/StoreTest"
python3 tests/webkit.py "$@"
