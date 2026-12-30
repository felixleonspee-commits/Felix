# Videos mit Cinetic

Dieses Repo enthält zwei Video-Skills aus [Leonxlnx/cinetic](https://github.com/Leonxlnx/cinetic) (MIT, Stand 07e41b2, v3.1):

- `cinetic-studio`: Standard für jedes neue Video. Rendert mit Python, Skia und FFmpeg.
- `cinetic`: Remotion/React-Kit. Nur für bestehende Remotion-Projekte oder wenn Remotion ausdrücklich gewünscht ist.

Die Skill-Ordner nicht bearbeiten, sie sind eine unveränderte Kopie.

## Vor dem ersten Rendern

```sh
videos/setup.sh   # wenige Sekunden, kann beliebig oft laufen
```

Danach die Studio-Skripte mit `.venv/bin/python` starten, nicht mit `python`.

Remotion darf hier kein eigenes Chromium laden, und Node nutzt den Proxy nur mit Schalter. Vor jedem Aufruf von `frames.mjs` oder `sfx.mjs` setzen:

```sh
export CINETIC_BROWSER="$(readlink -f /opt/pw-browsers/chromium_headless_shell)" CINETIC_CONCURRENCY=4 NODE_USE_ENV_PROXY=1
```

## Projekte

- Jeder Film bekommt einen Ordner `videos/<name>/` mit Quellcode, Credits und verwendeten Audiodateien.
- Renderergebnisse nach `videos/<name>/out/`, Zwischenstände nach `videos/<name>/work/`. Beide ignoriert Git, fertige Filme deshalb immer direkt an Felix schicken.
- Für Reels, TikTok und Shorts 1080 × 1920 von der ersten Einstellung an, sonst 1920 × 1080. Immer 60 fps.
- Texte im Video und Sprechertexte auf Deutsch, außer Felix wünscht etwas anderes. Vor dem Rendern durch den Skill `humanizer` schicken.
- Schrift: Inter liegt unter `/usr/share/fonts/opentype/inter/`. Weitere Schriften gibt es über npm (`@fontsource/...`).
- Sprecherstimme: ElevenLabs-Connector, falls verbunden. Danach Wortzeiten mit `cinetic-studio/assets/phrasing.html` oder einer Transkription abgleichen.
- Musik und Effekte laden in der Cloud-Umgebung „Felix Videos“ von mixkit.co, incompetech.com, bigsoundbank.com und scottbuckley.com.au. Andere Quellen sind gesperrt.
- Musik und Effekte nur mit geklärter Lizenz. Quelle und Lizenz in `videos/<name>/CREDITS.md` festhalten.
