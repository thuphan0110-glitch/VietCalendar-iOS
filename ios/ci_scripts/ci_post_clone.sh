#!/bin/sh
# Xcode Cloud executes this hook from the directory adjacent to the project.
set -eu
cd "$(dirname "$0")/../.."
python3 build_web.py
python3 ios/preflight.py
