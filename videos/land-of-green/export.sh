#!/usr/bin/env bash
# Bild und Ton zusammenführen, zwei Durchläufe bei 18 Mbit/s
set -e; cd "$(dirname "$0")"
V="-c:v libx264 -preset fast -b:v 18M -maxrate 26M -bufsize 36M -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -passlogfile work/pass"
ffmpeg -v error -y -i out/part-000.mp4 $V -pass 1 -an -f null -
ffmpeg -v error -y -i out/part-000.mp4 -i out/ton.wav -map 0:v -map 1:a $V -pass 2 -c:a aac -b:a 256k -t 26.4 -movflags +faststart out/land-of-green.mp4
