# Tafelkiste

Werkzeuge und Spiele für den Unterricht, die im Browser laufen. Bei den Mitmach-Werkzeugen tippt die Klasse einen sechsstelligen Code ein oder scannt einen QR-Code. Niemand braucht ein Konto.

## Starten

Node.js ab Version 18 reicht, weitere Pakete braucht der Server nicht.

```bash
cd tafelkiste
node server.js          # läuft auf http://localhost:8080
PORT=3000 node server.js
```

Damit Handys und iPads im Schulnetz mitmachen können, muss der Rechner für sie erreichbar sein. Das Mikrofon (Lautstärke, Flüsterwiese) funktioniert im Browser nur über HTTPS oder auf `localhost`. Für den echten Betrieb gehört der Server also hinter einen Reverse Proxy mit Zertifikat, zum Beispiel Caddy oder nginx.

## Was drin ist

| Bereich | Werkzeuge |
|---|---|
| Mitmachen (mit Code) | Umfrage, Wortwolke, Zeitstrahl, Standpunkt, Argumentationswippe, Textbaustelle, Satzbaustelle |
| An der Tafel | Glücksrad, Timer mit Phasen, Lautstärke, Flüsterwiese, Winkel, Bruchwerkstatt (frei legen und 9 Aufgabenstufen), Würfel und Zufall |
| Arbeitsblätter | Wortsuchrätsel, Kreuzworträtsel, jeweils mit Lösungsblatt zum Drucken |
| Organisation | Sitzplan, Gruppen bilden, QR-Code |
| Klassenspiele | Paarspiel (Memory), Begriffe raten, Escape-Room mit eigenem Rätselbaukasten |

## Daten

- Live-Runden liegen nur im Arbeitsspeicher. Nach acht Stunden ohne Aktivität oder beim Neustart sind sie weg.
- Jedes Schülergerät bekommt eine zufällige Kennung im Browser, damit Umfragen nicht doppelt zählen. Namen werden nie abgefragt.
- Eingaben der Lehrkraft (Namenslisten, Sitzplan, Rätsel) speichert nur deren Browser.
- Keine Cookies, kein Tracking, keine Schriften oder Skripte von fremden Servern.

## Aufbau

```
server.js              Statische Dateien und Raum-API (Server-Sent Events)
public/index.html      Einstieg
public/css/style.css   Gestaltung
public/js/app.js       Routing, Startseite, Übersicht, Code-Eingabe, Schülersicht
public/js/live.js      Gerüst für Mitmach-Werkzeuge (Code, QR, Live-Updates)
public/js/tools/       Ein Modul pro Werkzeug
public/vendor/         qrcode-generator (MIT)
public/fonts/          Outfit (SIL Open Font License)
```

Ein neues Werkzeug braucht einen Eintrag in `public/js/tools/index.js` und eine Datei `public/js/tools/<id>.js`, die `mount(root)` exportiert. Mitmach-Werkzeuge exportieren zusätzlich `student(root, room, code)` und brauchen einen Raumtyp in `server.js`.

## Herkunft

Inspiriert vom Funktionsumfang von lehrerkoffer.de. Code, Texte, Gestaltung, Icons und Beispielinhalte sind eigenständig neu geschrieben.
