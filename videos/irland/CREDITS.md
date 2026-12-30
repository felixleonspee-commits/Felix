# Quellen und Lizenzen

Länge 25 s, 1080 × 1920, 30 Bilder pro Sekunde wie das Ausgangsvideo.

- Bild: ausschließlich Szenen aus `Irland_Highlights_60s_1080p.mp4` von Felix (1280 × 720). Das Video liegt nicht im Repo, weil es öffentlich ist.
- Musik und Geräusche: wie in `../welle-wald/CREDITS.md`. `../welle-wald/clips-laden.sh` lädt die Mixkit-Dateien nach.
- Schrift: Bricolage Grotesque 700, SIL Open Font License 1.1

## Neu bauen

```sh
export PATH="/home/user/Felix/.tools/ffmpeg/bin:$PATH"
mkdir -p work/irl out && ffmpeg -i Irland_Highlights_60s_1080p.mp4 -q:v 1 -qmin 1 work/irl/%04d.jpg
../../.venv/bin/python film.py render && ../../.venv/bin/python ton.py && ./export.sh
```
