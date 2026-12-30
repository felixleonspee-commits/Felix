#!/usr/bin/env bash
# Richtet die Video-Werkzeuge für Cinetic ein. Kann beliebig oft laufen.
set -euo pipefail
cd "$(dirname "$0")/.."

need=()
ldconfig -p | grep -q 'libEGL.so.1' || need+=(libegl1)
ldconfig -p | grep -q 'libGL.so.1' || need+=(libgl1)
command -v ffmpeg >/dev/null || need+=(ffmpeg)
if [ ${#need[@]} -gt 0 ]; then
  apt-get update -qq || true
  DEBIAN_FRONTEND=noninteractive apt-get install -y -qq "${need[@]}" >/dev/null
fi

[ -x .venv/bin/python ] || uv venv -q .venv
uv pip install -q --python .venv/bin/python -r videos/requirements.txt
# Playwright muss zum vorinstallierten Chromium passen, sonst sucht es einen anderen Browser.
pw=$(node -p "require('playwright/package.json').version" 2>/dev/null || true)
uv pip install -q --python .venv/bin/python "playwright${pw:+==$pw}"
.venv/bin/python -c 'import cv2, numpy, scipy, skia, uharfbuzz, playwright'
echo "Video-Werkzeuge bereit: $(pwd)/.venv/bin/python"

# Lemo-Opuscar lädt aus dem Netz. Scheitert das, bleiben Cinetic und die Sitzung trotzdem nutzbar.
videos/setup-lemo.sh || echo "Lemo-Opuscar ist nicht vollständig eingerichtet. Später erneut: videos/setup-lemo.sh"
