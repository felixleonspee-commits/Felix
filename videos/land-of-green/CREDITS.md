# Quellen und Lizenzen

Länge 26,4 s, 1080 × 1920, 30 Bilder pro Sekunde, 100 bpm.

- Bild: neun eigene Clips und ein Foto von Felix. Sie liegen nicht im Repo, weil es öffentlich ist. Das Kennzeichen des Wohnmobils ist weichgezeichnet, der Himmel bei SALT, STAY und im Schlussbild durch eine Farbfläche ersetzt.
- Musik: „Silver Lining“ (Mixkit 1191), Mixkit Stock Music Free License, https://mixkit.co/license/. Takt 12 bis 19, dann Schnitt auf den Schluss ab Takt 36.
- Aufschlag: Mixkit, Sound Effects Free License, wie in `../welle-wald/CREDITS.md`. Wischer sind selbst erzeugt.
- Schrift: Anybody (variabel), SIL Open Font License 1.1, siehe `assets/OFL.txt`

## Neu bauen

Musik als `audio/silver-lining.mp3` und `impact.wav` aus `../welle-wald/audio/` nach `audio/` legen, das Foto als `work/foto.jpg`.

```sh
export PATH="/home/user/Felix/.tools/ffmpeg/bin:$PATH"; P=../../.venv/bin/python; mkdir -p out work
./extract.sh <Ordner mit den Clips> && $P prep.py && $P film.py render && $P ton.py && ./export.sh
```
