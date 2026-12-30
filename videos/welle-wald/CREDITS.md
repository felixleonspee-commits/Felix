# Quellen und Lizenzen

Länge 25 s, 1080 × 1920, 24 Bilder pro Sekunde. Das Quellmaterial liegt in 23,976 Bildern pro Sekunde vor, deshalb nicht 60.

## Bildmaterial

Alle Clips stehen unter der Mixkit Stock Video Free License (https://mixkit.co/license/#videoFree). Eine Namensnennung ist nicht nötig. Die Clips sind beschnitten, umgefärbt und mit Effekten versehen.

- A snow-capped mountain peak densely covered with trees on its slopes under a clear blue sky: https://mixkit.co/free-stock-video/a-snow-capped-mountain-peak-densely-covered-with-trees-on-its-51669/
- A skilled cyclist jumping a ramp amidst the forest: https://mixkit.co/free-stock-video/a-skilled-cyclist-jumping-a-ramp-amidst-the-forest-44333/
- Cyclist doing a stunt in nature: https://mixkit.co/free-stock-video/cyclist-doing-a-stunt-in-nature-44343/
- Mountain biker doing a platform jump in the woods: https://mixkit.co/free-stock-video/mountain-biker-doing-a-platform-jump-in-the-woods-44332/
- Mountain bikers practicing in a forest: https://mixkit.co/free-stock-video/mountain-bikers-practicing-in-a-forest-44346/
- Two mountain bikers jumping off ramps in a forest: https://mixkit.co/free-stock-video/two-mountain-bikers-jumping-off-ramps-in-a-forest-44330/
- Aerial view of people surfing: https://mixkit.co/free-stock-video/aerial-view-of-people-surfing-1074/
- Aerial view of the sea and people surfing: https://mixkit.co/free-stock-video/aerial-view-of-the-sea-and-people-surfing-1071/
- People practicing paddle surfing during a sunset: https://mixkit.co/free-stock-video/people-practicing-paddle-surfing-during-a-sunset-51442/
- People surfing: https://mixkit.co/free-stock-video/people-surfing-1163/
- Person surfing: https://mixkit.co/free-stock-video/person-surfing-1127/
- Surfer riding the waves: https://mixkit.co/free-stock-video/surfer-riding-the-waves-1076/
- Surfer walking back to the beach: https://mixkit.co/free-stock-video/surfer-walking-back-to-the-beach-1064/
- Surfing waves near a shoreline at sunset: https://mixkit.co/free-stock-video/surfing-waves-near-a-shoreline-at-sunset-38901/
- Tracking shot of a person surfing waves: https://mixkit.co/free-stock-video/tracking-shot-of-a-person-surfing-waves-1128/

## Ton

- Musik: „South Waves“, Mixkit 555, https://mixkit.co/free-stock-music/ (Mixkit Stock Music Free License)
- Kameraauslöser: Mixkit 1133, Aufprall: Mixkit 2070, https://mixkit.co/free-sound-effects/ (Mixkit Sound Effects Free License)
- Projektor: „8 mm projector“ von Joseph Sardin, https://bigsoundbank.com/8mm-projector-2-s2824.html (CC0)
- Rauschen und Gischt erzeugt `ton.py`.

## Schrift und Freisteller

- Bricolage Grotesque 700, SIL Open Font License 1.1, über `@fontsource/bricolage-grotesque`
- `assets/surf.png` und `assets/bike.png` sind aus den oben genannten Clips freigestellt (Modell isnet-general-use, Brett und Lenker von Hand ergänzt).

## Neu bauen

Die Mixkit-Dateien und die Freisteller fehlen im Repo, weil es öffentlich ist und die Lizenz keine Weitergabe der Einzeldateien erlaubt. Die Skripte holen sie zurück.

```sh
export PATH="/home/user/Felix/.tools/ffmpeg/bin:$PATH"
./clips-laden.sh work/quelle && ./extract.sh "$PWD/work/quelle"
python freisteller.py work/quelle isnet-general-use.onnx   # Hinweise im Skript
../../.venv/bin/python film.py render && ../../.venv/bin/python ton.py && ./export.sh
```
