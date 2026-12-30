#!/usr/bin/env bash
# Schneidet die benötigten Stellen aus den Mixkit-Clips als Einzelbilder. $1 = Ordner mit surf/ mtb/ land/
set -e; cd "$(dirname "$0")"
python3 -c "
import json
for k,(p,s,d) in json.load(open('clips.json')).items(): print(k,p,s,d)" | { while read k p s d; do
 mkdir -p work/$k; ffmpeg -nostdin -v error -y -ss $s -t $d -i "$1/$p.mp4" -q:v 1 -qmin 1 work/$k/%04d.jpg & done; wait; }
