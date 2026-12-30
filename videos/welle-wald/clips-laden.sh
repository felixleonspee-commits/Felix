#!/usr/bin/env bash
# Lädt die Mixkit-Clips nach $1 und prüft die Prüfsummen.
set -euo pipefail
get(){ mkdir -p "$Z/$(dirname "$1")"; [ -s "$Z/$1" ] || curl -fsS --retry 3 -o "$Z/$1" "$2"; echo "$3  $Z/$1" | sha256sum -c --quiet; }
Z="$1"
get land/a-snow-capped-mountain-peak-densely.mp4 https://assets.mixkit.co/videos/51669/51669-1080.mp4 22048f075da6e6aae3c57b065ea84d622d887bd82b64571ec65ab1b4e3cb6404
get mtb/a-skilled-cyclist-jumping-a-ramp.mp4 https://assets.mixkit.co/videos/44333/44333-1080.mp4 8d784ec3facec2b3b5e3f5099bf888927180b3a8464ceba6c34a69b8d4333e7b
get mtb/cyclist-doing-a-stunt-in-nature.mp4 https://assets.mixkit.co/videos/44343/44343-1080.mp4 74f91a76e592fbd7c4898c3743b404f7f938bd77b2c1fe20bc996c5d0c778863
get mtb/mountain-biker-doing-a-platform-jump.mp4 https://assets.mixkit.co/videos/44332/44332-1080.mp4 9453c866d5fda41ca6e9b2381269a22e64bd90928c064b6a34ba3f2e004bb2c2
get mtb/mountain-bikers-practicing-in-a-forest.mp4 https://assets.mixkit.co/videos/44346/44346-1080.mp4 fac30d10a61075a7be62d6536ada3f54e694a983d98b56b01fa629ab727f8333
get mtb/two-mountain-bikers-jumping-off-ramps.mp4 https://assets.mixkit.co/videos/44330/44330-1080.mp4 c5607a23521635120fcda83b9f6dc551ad222e3ff48aeef7fce43815f27d405f
get surf/aerial-view-of-people-surfing.mp4 https://assets.mixkit.co/videos/1074/1074-1080.mp4 479ad25abf10705866934d6c9953b5bd5cc50e8088512dc95d9b591b1bd83f09
get surf/aerial-view-of-the-sea-and.mp4 https://assets.mixkit.co/videos/1071/1071-1080.mp4 6a171368b6ff085fa328c727e91c2732c505bc7f79241bc792d472411584ad3d
get surf/people-practicing-paddle-surfing-during-a.mp4 https://assets.mixkit.co/videos/51442/51442-1080.mp4 b459a93691d3ccddeead66a9b7fd050336442707f99157a7045788ce8bad31eb
get surf/people-surfing.mp4 https://assets.mixkit.co/videos/1163/1163-1080.mp4 abf717bb56d179b5260f4f6afab06f7084c67805cd500bff2e415ba3d22fcf9c
get surf/person-surfing.mp4 https://assets.mixkit.co/videos/1127/1127-1080.mp4 0c2f59a7200693710b6d9b3df1a0cd700e490f521a58cc5f951e2a1183d99848
get surf/surfer-riding-the-waves.mp4 https://assets.mixkit.co/videos/1076/1076-1080.mp4 f7be5c58178717a42d57dc1871f834bac8e1c9bde0c7a99888214415796e0fae
get surf/surfer-walking-back-to-the-beach.mp4 https://assets.mixkit.co/videos/1064/1064-1080.mp4 d1f4701722bbaf99a823f10081a539480b597b7dd5a1c8c24a59b7a7fb744135
get surf/surfing-waves-near-a-shoreline-at.mp4 https://assets.mixkit.co/videos/38901/38901-1080.mp4 29617a7cf169fa8654e2318812dd6e575bca36f43c5d7e8f7ff1f4ceaf4ba0c3
get surf/tracking-shot-of-a-person-surfing.mp4 https://assets.mixkit.co/videos/1128/1128-1080.mp4 f5e75816f5cca9be564df66a4d74f7c01f213cec386da9ad350c0cba76f5d273
# Ton: Mixkit-Dateien liegen nicht im Repo
A="$(dirname "$0")/audio"; mkdir -p "$A"
[ -s "$A/south-waves.mp3" ] || curl -fsS -o "$A/south-waves.mp3" https://assets.mixkit.co/music/555/555.mp3
for p in shutter:1133 impact:2070; do n=${p%:*}; i=${p#*:}
 [ -s "$A/$n.wav" ] || { curl -fsS -o "$Z/$n.mp3" "https://assets.mixkit.co/active_storage/sfx/$i/$i-preview.mp3"; ffmpeg -nostdin -v error -y -i "$Z/$n.mp3" "$A/$n.wav"; }
done
