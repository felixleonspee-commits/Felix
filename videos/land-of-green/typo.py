"""Variable Schrift als Umriss: setzt ein Wort randlos auf eine Zielbreite und wählt die Buchstabenbreite passend zur Höhe."""
import functools, numpy as np, cv2
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
FONTS = {}
@functools.lru_cache(None)
def outline(path, ch, loc):
    f = FONTS.setdefault(path, TTFont(path)); gs = f.getGlyphSet(location=dict(loc)); g = f.getBestCmap()[ord(ch)]
    pen = DecomposingRecordingPen(gs); gs[g].draw(pen); C, cur = [], []
    for op, a in pen.value:
        if op == 'moveTo': cur = [a[0]]
        elif op == 'lineTo': cur.append(a[0])
        elif op == 'qCurveTo':
            pts = list(a)
            if pts[-1] is None: pts = pts[:-1]; m = ((pts[0][0] + pts[-1][0]) / 2, (pts[0][1] + pts[-1][1]) / 2); cur = [m]; pts.append(m)
            p0 = cur[-1]
            for i in range(len(pts) - 1):
                c = pts[i]; e = pts[i + 1] if i == len(pts) - 2 else ((pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2)
                cur += [((1 - t) ** 2 * p0[0] + 2 * t * (1 - t) * c[0] + t * t * e[0], (1 - t) ** 2 * p0[1] + 2 * t * (1 - t) * c[1] + t * t * e[1]) for t in np.linspace(0, 1, 13)[1:]]; p0 = e
        elif op == 'curveTo':
            p0, (c1, c2, e) = cur[-1], a
            cur += [tuple((1 - t) ** 3 * np.array(p0) + 3 * t * (1 - t) ** 2 * np.array(c1) + 3 * t * t * (1 - t) * np.array(c2) + t ** 3 * np.array(e)) for t in np.linspace(0, 1, 13)[1:]]
        elif op in ('closePath', 'endPath'): C.append(np.array(cur, 'f8')); cur = []
    return C, gs[g].width
@functools.lru_cache(None)
def word(path, s, loc, track=0):
    """Liste von Buchstaben (je Liste von Konturen), linker Rand bei 0, Grundlinie 0, y nach unten. Dazu Breite."""
    x, L = 0, []
    for ch in s:
        if ch == ' ': x += 250 + track; continue
        C, w = outline(path, ch, loc); L.append([c * (1, -1) + (x, 0) for c in C]); x += w + track
    lo = min(c[:, 0].min() for l in L for c in l); hi = max(c[:, 0].max() for l in L for c in l)
    return [[c - (lo, 0) for c in l] for l in L], hi - lo
def cap(path, loc): C, _ = outline(path, 'H', loc); return max(c[:, 1].max() for c in C)
def area(c): return np.sum(c[:, 0] * np.roll(c[:, 1], -1) - c[:, 1] * np.roll(c[:, 0], -1)) / 2
def split(l):
    """Außenformen und Löcher eines Buchstabens (Konturen dürfen sich überlappen)."""
    A = [area(c) for c in l]; sg = np.sign(A[int(np.argmax(np.abs(A)))]); return [c for c, a in zip(l, A) if a * sg > 0], [c for c, a in zip(l, A) if a * sg < 0]
def fill(m, c, v): cv2.fillPoly(m, [np.round(np.clip(c, -30000, 30000) * 16).astype('i4')], v, cv2.LINE_AA, 4)
def draw(m, letters):
    for l in letters:
        o, h = split(l)
        for c in o: fill(m, c, 255)
        for c in h: fill(m, c, 0)
    return m
F = 'assets/Anybody.ttf'
def loc(w, g): return (('wdth', round(float(w), 1)), ('wght', g))
@functools.lru_cache(None)
def fit_w(s, ratio, g, track=0):
    """Buchstabenbreite (wdth), bei der Höhe/Breite des Worts = ratio ist."""
    a, b = 50., 150.
    for _ in range(9):
        m = (a + b) / 2; r = cap(F, loc(m, g)) / word(F, s, loc(m, g), track)[1]; a, b = (m, b) if r > ratio else (a, m)
    return (a + b) / 2
def line(s, x, base, w, h, g=850, track=0):
    """Wort exakt w breit und h hoch, linke Kante x, Grundlinie base."""
    wd = fit_w(s, round(h / w, 3), g, track); L, ww = word(F, s, loc(wd, g), track); c = cap(F, loc(wd, g))
    return [[k * (w / ww, h / c) + (x, base) for k in l] for l in L]
