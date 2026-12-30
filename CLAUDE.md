# Videos

## Welcher Skill

- Produktfilm, Feature-Demo, animierte Schrift, moderner Werbe- oder Erklärclip: `cinetic-studio`.
- Kurzfilm in einem erkennbaren Bildstil (Tafelkreide, Aquarell, Papier-Pop-up, Pixel, Blaupause …) oder ein eigener wiederverwendbarer Stil: `lemo-opuscar`.
- Nennt Felix keinen Stil, einen Vorschlag mit kurzer Begründung machen.

## Cinetic

Zwei Skills aus [Leonxlnx/cinetic](https://github.com/Leonxlnx/cinetic) (MIT, Stand 07e41b2, v3.1):

- `cinetic-studio`: Standard für jedes neue Video. Rendert mit Python, Skia und FFmpeg.
- `cinetic`: Remotion/React-Kit. Nur für bestehende Remotion-Projekte oder wenn Remotion ausdrücklich gewünscht ist.

Die Skill-Ordner nicht bearbeiten, sie sind eine unveränderte Kopie.

### Vor dem ersten Rendern

```sh
videos/setup.sh   # wenige Sekunden, kann beliebig oft laufen
```

Danach die Studio-Skripte mit `.venv/bin/python` starten, nicht mit `python`.

Remotion darf hier kein eigenes Chromium laden, und Node nutzt den Proxy nur mit Schalter. Vor jedem Aufruf von `frames.mjs` oder `sfx.mjs` setzen:

```sh
export CINETIC_BROWSER="$(readlink -f /opt/pw-browsers/chromium_headless_shell)" CINETIC_CONCURRENCY=4 NODE_USE_ENV_PROXY=1
```

## Lemo-Opuscar

Der Skill stammt aus [lemomo-ai/lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar) (Stand 439b98a). Die Bibliothek mit 99 Stilen liegt in `~/lemo-opuscar` und aktualisiert sich bei jedem Aufruf des Setups.

- `videos/setup.sh` richtet sie mit ein, einzeln geht es mit `videos/setup-lemo.sh`.
- Vor jedem Befehl der Bibliothek FFmpeg 8 nach vorn stellen, das System-FFmpeg ist zu alt: `export PATH="/home/user/Felix/.tools/ffmpeg/bin:$PATH"`
- Projektordner ist auch hier `videos/<name>/`, nicht `films/<name>/`.
- Deutsche Sprecherstimme über ElevenLabs. Die mitgelieferte Stimme Kokoro kann kein Deutsch, edge-tts und das Whisper-Modell sind im Netzwerk nicht freigegeben. Deshalb `deps voice` nicht installieren.
- Klangbibliotheken (70 bis 420 MB) lädt der Sampler bei Bedarf selbst von GitHub.
- Stile mit ✦ (Manga Panels, Text Flash Cuts, Comic History Cartoon) brauchen einen Bildgenerator.
- Ohne GPU rendern aufwendige 3D-Stile langsam. Vorher ein paar Einzelbilder messen.
- Eigene Stile landen über `~/lemo-my-styles` in `videos/meine-stile/`. Nach dem Speichern committen, sonst gehen sie mit dem Container verloren.

## Projekte

- Jeder Film bekommt einen Ordner `videos/<name>/` mit Quellcode, Credits und verwendeten Audiodateien.
- Renderergebnisse nach `videos/<name>/out/`, Zwischenstände nach `videos/<name>/work/`. Beide ignoriert Git, fertige Filme deshalb immer direkt an Felix schicken.
- Für Reels, TikTok und Shorts 1080 × 1920 von der ersten Einstellung an, sonst 1920 × 1080. Cinetic mit 60 fps, Lemo-Opuscar mit der Bildrate des Stils.
- Texte im Video und Sprechertexte auf Deutsch, außer Felix wünscht etwas anderes. Vor dem Rendern durch den Skill `humanizer` schicken.
- Schrift: Inter liegt unter `/usr/share/fonts/opentype/inter/`. Weitere Schriften gibt es über npm (`@fontsource/...`).
- Sprecherstimme: ElevenLabs-Connector, falls verbunden. Danach Wortzeiten mit `cinetic-studio/assets/phrasing.html` oder einer Transkription abgleichen.
- Musik und Effekte laden in der Cloud-Umgebung „Felix Videos“ von mixkit.co, incompetech.com, bigsoundbank.com und scottbuckley.com.au. Andere Quellen sind gesperrt.
- Musik und Effekte nur mit geklärter Lizenz. Quelle und Lizenz in `videos/<name>/CREDITS.md` festhalten.
