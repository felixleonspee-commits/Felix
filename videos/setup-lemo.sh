#!/usr/bin/env bash
# Richtet Lemo-Opuscar ein: FFmpeg 8, Stilbibliothek, Pakete. Kann beliebig oft laufen.
set -euo pipefail
cd "$(dirname "$0")/.."
repo=$PWD

# FFmpeg 7+ wird gebraucht, das System hat 6.1. Eigene Kopie, das System bleibt unverändert.
if [ ! -x .tools/ffmpeg/bin/ffmpeg ]; then
  f=ffmpeg-n8.1-latest-linux64-gpl-8.1.tar.xz
  u=https://github.com/BtbN/FFmpeg-Builds/releases/download/latest
  t=$(mktemp -d); trap 'rm -rf "$t"' EXIT
  curl -fsSL --retry 3 -o "$t/$f" "$u/$f"
  curl -fsSL --retry 3 -o "$t/sums" "$u/checksums.sha256"
  (cd "$t" && grep " $f\$" sums | sha256sum -c --quiet -)
  rm -rf .tools/ffmpeg; mkdir -p .tools/ffmpeg
  tar -xJf "$t/$f" -C .tools/ffmpeg --strip-components=1
fi
export PATH="$repo/.tools/ffmpeg/bin:$PATH"

# Eigene Stile im Repo ablegen, sonst gehen sie mit dem Container verloren.
[ -e "$HOME/lemo-my-styles" ] || ln -s "$repo/videos/meine-stile" "$HOME/lemo-my-styles"

export LEMO_OPUSCAR_HOME="${LEMO_OPUSCAR_HOME:-$HOME/lemo-opuscar}"
sh .claude/skills/lemo-opuscar/scripts/setup.sh deps music
