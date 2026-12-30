# Quellen und Lizenzen

Länge 25 s, 1080 × 1920, 30 Bilder pro Sekunde, 115 bpm.

- Bild: eigene Clips von Felix. Sie liegen nicht im Repo, weil es öffentlich ist. Schnittliste mit Quellbildern in `schnitt.py`.
- Hochrechnung: Real-ESRGAN `realesr-general-x4v3` und `realesr-general-wdn-x4v3` je zur Hälfte, BSD-3-Clause, https://github.com/xinntao/Real-ESRGAN (Release v0.2.5.0). Zeitlupen enthalten berechnete Zwischenbilder.
- Musik: „Before the Dawn“ (Mixkit 619), Mixkit Stock Music Free License, https://mixkit.co/license/. Takte 88 bis 91, 80 bis 86, 88.
- Aufschlag: Mixkit, Sound Effects Free License, wie in `../welle-wald/CREDITS.md`. Brandung und Wischer sind selbst erzeugt.
- Schrift: Archivo (variabel), SIL Open Font License 1.1, siehe `assets/OFL.txt`

## Neu bauen

Die Quellbilder kommen aus `../irland/work/irl` und `../land-of-green/work`. Musik als `audio/before-the-dawn.mp3` und `impact.wav` aus `../welle-wald/audio/` nach `audio/` legen.

`modell.py` wandelt die beiden `.pth`-Dateien in `sr.onnx` um (nach `work/` legen) und braucht `onnx`, `hochrechnen.py` braucht `onnxruntime`. Das Hochrechnen dauert ohne GPU etwa 16 Minuten.

```sh
export PATH="/home/user/Felix/.tools/ffmpeg/bin:$PATH"; P=../../.venv/bin/python
python modell.py realesr-general-x4v3.pth realesr-general-wdn-x4v3.pth .5 && python hochrechnen.py
$P film.py render && $P ton.py && ./export.sh
```
