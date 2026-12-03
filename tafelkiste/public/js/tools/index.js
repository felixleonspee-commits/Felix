// Verzeichnis aller Werkzeuge. Die Module werden erst beim Öffnen geladen.
export const CATEGORIES = [
  { id: 'live', name: 'Mitmachen', desc: 'Die Klasse antwortet vom eigenen Gerät, per Code oder QR.' },
  { id: 'tafel', name: 'An der Tafel', desc: 'Für den Beamer oder das Board. Kein Gerät für die Klasse nötig.' },
  { id: 'blatt', name: 'Arbeitsblätter', desc: 'Eingeben, ansehen, drucken. Mit Lösungsblatt.' },
  { id: 'orga', name: 'Organisation', desc: 'Sitzplan, Gruppen, QR-Codes.' },
  { id: 'spiel', name: 'Klassenspiele', desc: 'Für Vertretungsstunden, Wiederholung oder den letzten Tag vor den Ferien.' },
];

export const TOOLS = [
  { id: 'umfrage', name: 'Umfrage', cat: 'live', live: 'umfrage', desc: 'Frage stellen, die Klasse stimmt anonym ab. Die Balken wachsen live.' },
  { id: 'wortwolke', name: 'Wortwolke', cat: 'live', live: 'wortwolke', desc: 'Begriffe sammeln. Was öfter kommt, wird größer.' },
  { id: 'zeitstrahl', name: 'Zeitstrahl', cat: 'live', live: 'zeitstrahl', desc: 'Ereignisse mit Jahr eintragen, der Strahl ordnet sie ein.' },
  { id: 'standpunkt', name: 'Standpunkt', cat: 'live', live: 'standpunkt', desc: 'These zeigen, alle stellen sich auf einer Linie auf und begründen.' },
  { id: 'wippe', name: 'Argumentationswippe', cat: 'live', live: 'wippe', desc: 'Pro und Contra mit Gewicht. Am Ende neigt sich die Wippe.' },
  { id: 'textbaustelle', icon: 'text', name: 'Textbaustelle', cat: 'live', live: 'textbaustelle', desc: 'Text in Abschnitte teilen, die Klasse bringt sie in Reihenfolge.' },
  { id: 'satzbaustelle', icon: 'satz', name: 'Satzbaustelle', cat: 'live', live: 'satzbaustelle', desc: 'Wortbausteine vorgeben, alle bauen daraus Sätze.' },

  { id: 'gluecksrad', name: 'Glücksrad', cat: 'tafel', desc: 'Namen eintragen, drehen. Wer dran war, fliegt auf Wunsch raus.' },
  { id: 'timer', name: 'Timer', cat: 'tafel', desc: 'Countdown oder Ablauf mit mehreren Phasen, groß an der Wand.' },
  { id: 'lautstaerke', name: 'Lautstärke', cat: 'tafel', desc: 'Zeigt per Mikrofon, wie laut es in der Klasse ist.' },
  { id: 'fluesterwelt', icon: 'fluester', name: 'Flüsterwiese', cat: 'tafel', desc: 'Je länger es ruhig bleibt, desto mehr Tiere kommen auf die Wiese.' },
  { id: 'winkel', name: 'Winkel', cat: 'tafel', desc: 'Winkel mit dem Finger drehen, Gradzahl und Winkelart ablesen.' },
  { id: 'bruch', name: 'Bruchwerkstatt', cat: 'tafel', desc: 'Pizza oder Schokolade teilen, Brüche vergleichen, Aufgaben lösen.' },
  { id: 'wuerfel', name: 'Würfel und Zufall', cat: 'tafel', desc: 'Bis zu sechs Würfel, Münzwurf und Zufallszahl.' },

  { id: 'wortsuche', name: 'Wortsuchrätsel', cat: 'blatt', desc: 'Wörter eingeben, Gitter erzeugen, Rätsel und Lösung drucken.' },
  { id: 'kreuzwort', name: 'Kreuzworträtsel', cat: 'blatt', desc: 'Begriffe mit Hinweisen eingeben, das Gitter baut sich selbst.' },

  { id: 'sitzplan', name: 'Sitzplan', cat: 'orga', desc: 'Tische anordnen, Namen verteilen, mischen und drucken.' },
  { id: 'gruppen', name: 'Gruppen bilden', cat: 'orga', desc: 'Klassenliste rein, Zufallsgruppen raus.' },
  { id: 'qr', name: 'QR-Code', cat: 'orga', desc: 'Link oder Text eingeben, QR-Code als Bild speichern.' },

  { id: 'paarspiel', icon: 'paar', name: 'Paarspiel', cat: 'spiel', desc: 'Eigene Paare anlegen und als Memory spielen, in Teams oder allein.' },
  { id: 'begriffe', name: 'Begriffe raten', cat: 'spiel', desc: 'Ein Team erklärt, die anderen raten. Mit Zeit und Punkten.' },
  { id: 'escape', name: 'Escape-Room', cat: 'spiel', desc: 'Rätselkette mit Schlössern. Die Klasse knackt Schloss für Schloss.' },
];

export const LIVE_TYPES = Object.fromEntries(TOOLS.filter((t) => t.live).map((t) => [t.live, t]));
export const loadTool = (id) => import(`./${id}.js`).then((m) => m.default);
