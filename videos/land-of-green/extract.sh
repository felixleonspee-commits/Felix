#!/usr/bin/env bash
# Einzelbilder der benutzten Stellen. $1 = Ordner mit Felix' Clips
set -e; cd "$(dirname "$0")"; U="$1"
x(){ mkdir -p work/$1; ffmpeg -nostdin -v error -y -threads 2 -ss $3 -t $4 -i "$(ls "$U"/$2)" -fps_mode passthrough -q:v 1 -qmin 1 work/$1/%04d.jpg; }
x auto  '*IMG_6885.mov' 0 7 & x anlieger '*Kiwiw_anlieger.mp4' 0 8.8 & x schafe '*Ohne_Titel.mp4' 6 8.4 & wait
x wald '*Anlieger_wald.mp4' 0 7.8 & x welle '*Felix_lizzy.mp4' 5 9 & x reihe '*IMG_6942.mp4' 3 11 & wait
x womo '*IMG_6949.mp4' 0 14.8 & x kuppe '*IMG_6916.mp4' 0 8 & x hang '*drohne_steht_kurz.mp4' 18 6 & wait
