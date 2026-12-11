# Social-Media-Agenten für @ki.im.lehrerzimmer

Stand: 11.12.2026

Ziel: Der Kanal startet bei null Reichweite. In den ersten zwei Monaten geht es nur um Reichweite und Follower aus der richtigen Zielgruppe (Lehrkräfte). Ab Monat 3 kommt der Weg zum Geld dazu: eine E-Mail-Liste, danach die eigenen Tools und Fortbildungen.

Annahmen, solange du nichts anderes sagst: nur Instagram, Inhalte ohne Gesicht vor der Kamera (Karussells und Reels mit Bildschirmaufnahme), 3 Posts pro Woche, du gibst jeden Post vor der Veröffentlichung frei.

## Woher Reichweite bei null kommt

Ein neuer Account bekommt fast nur über zwei Wege Reichweite: Posts, die gespeichert und geteilt werden, und Kommentare unter größeren Accounts aus derselben Nische. Hashtags helfen kaum noch.

Für Lehrkräfte heißt das:

- Karussells zum Speichern: ein konkreter Prompt oder Ablauf für eine Aufgabe, die diese Woche ansteht (Zeugnisbemerkungen, Elternbrief, Differenzierung, Klassenarbeit korrigieren).
- Reels mit Bildschirmaufnahme: "So mache ich X in 60 Sekunden mit KI". Der Hook nennt die Zeitersparnis.
- Jeden Tag 15 Minuten Kommentare unter 5 bis 10 größeren Lehrer- und Bildungsaccounts, mit echter Meinung statt "Toller Beitrag!" (Skill `ig-comment`).

Trends heißen in dieser Nische vor allem drei Dinge: der Schulkalender (was steht Lehrkräften gerade bevor), KI-Neuigkeiten (neue Tools, Funktionen, Vorgaben der Länder, Datenschutz) und Reel-Formate, die bei anderen Accounts gerade überdurchschnittlich laufen.

## Vom Follower zum Umsatz

1. Ab dem ersten Post: Freebie per Kommentar-Stichwort. "Kommentiere PROMPT und ich schick dir die Vorlage." Die DM enthält den Link zu einer Seite, auf der man sich für die E-Mail-Liste einträgt (Skill `ig-dm`).
2. Ab etwa Monat 3: ein kleines bezahltes Produkt über die Liste, zum Beispiel ein Prompt-Paket zu einem Thema oder Zugang zu deinen Tools.
3. Parallel: Fortbildungen. Eine Seite oder ein Highlight "Fortbildung für dein Kollegium buchen". Schulen buchen schulinterne Fortbildungen oft, weil eine Lehrkraft aus dem Kollegium dir folgt. Der Kanal ist dafür dein Schaufenster.

## Die vier Agenten

Alle vier laufen als geplante Claude-Code-Sessions in diesem Repo und nutzen die Skills unter `.claude/skills`. Keiner von ihnen veröffentlicht selbst. Alles landet als Entwurf zur Freigabe in Metricool.

### 1. Trend-Scout (Montag und Donnerstag)

```
Du bist der Trend-Scout für @ki.im.lehrerzimmer (KI-Tools für Lehrkräfte, deutschsprachig).

1. Schulkalender: Welche Aufgaben stehen deutschen Lehrkräften in den nächsten 14 Tagen bevor? (Zeugnisse, Elternsprechtage, Klausurphasen, Ferienbeginn, Halbjahr.)
2. KI-News: Suche mit Firecrawl nach Neuigkeiten der letzten 7 Tage zu KI in der Schule: neue Funktionen bei ChatGPT, Claude, Gemini und fobizz, Beschlüsse der KMK oder der Länder, Datenschutz-Themen.
3. Formate: Lies .claude/instagram/swipe.md (falls vorhanden) für Hook-Formeln, die gerade laufen.

Gib 5 Themen aus, jeweils mit: Thema, Quelle (Link), warum es Lehrkräfte diese Woche interessiert, passendes Format (Karussell oder Reel), ein Hook-Entwurf.
Verwirf alles, was keinen Bezug zum Unterrichtsalltag hat, und alles ohne überprüfbare Quelle.
Speichere das Ergebnis als social-agenten/trends/JJJJ-MM-TT.md.
```

### 2. Redakteur (direkt nach dem Scout)

```
Du bist der Redakteur für @ki.im.lehrerzimmer.
Lies die neueste Datei in social-agenten/trends/ und die Stimme in .claude/instagram/voice.md.

Wähle die 2 Themen mit dem größten Nutzen für Lehrkräfte diese Woche.
- Karussell: Skill ig-carousel. Reel: Skill ig-reel (Skript für Bildschirmaufnahme, kein Gesicht).
- Caption mit Skill ig-caption. Jede Caption endet mit einem Kommentar-Stichwort für das passende Freebie.
- Jeden Text vor der Ausgabe durch den Skill humanizer schicken.
- Keine Fakten erfinden. Jede Behauptung über ein Tool oder eine Vorgabe braucht die Quelle aus der Trend-Datei.

Speichere die Entwürfe als social-agenten/entwuerfe/JJJJ-MM-TT-thema.md.
```

### 3. Planer (direkt nach dem Redakteur)

```
Lege jeden neuen Entwurf aus social-agenten/entwuerfe/ in Metricool als Post zur Freigabe an (createScheduledPostForReview).
Zeitpunkt: getBestTimeToPostByNetwork für Instagram. Höchstens ein Post pro Tag.
Kennzeichne KI-generierte Bilder oder Videos als solche.
Schreib mir am Ende eine kurze Liste: was eingeplant ist, wann, und was ich noch tun muss (zum Beispiel das Reel aufnehmen).
```

### 4. Analyst (am 1. jedes Monats)

```
Hol aus Metricool die Instagram-Zahlen des letzten Monats: Reichweite, Speicherungen, Shares, Kommentare, neue Follower, jeweils pro Post.
Werte sie mit dem Skill ig-audit aus: Welche 3 Posts liefen am besten und warum, was soll weg.
Schreib das Ergebnis nach social-agenten/auswertung/JJJJ-MM.md. Der Trend-Scout liest diese Datei mit und bevorzugt Themen und Formate, die funktioniert haben.
```

Einmal im Monat läuft zusätzlich `ig-viral`, um die Hook-Formeln in `swipe.md` aufzufrischen. Dafür brauchst du 6 bis 12 Vergleichsaccounts.

## Was du noch tun musst

1. Instagram in Metricool verbinden: https://app.metricool.com/brands/connections?blogId=8366914 (geht nur im Browser, nicht aus dem Chat).
2. Deine Stimme festlegen: 3 bis 5 Texte, die du selbst geschrieben hast (Captions, Nachrichten an Kolleg:innen, egal). Daraus entsteht `.claude/instagram/voice.md`.
3. Ein erstes Freebie: eine Prompt-Vorlage, die Lehrkräften sofort Zeit spart. Den Entwurf kann der Redakteur schreiben.
