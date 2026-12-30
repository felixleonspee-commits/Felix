"""Schnittliste: Schlag von/bis, Quelle, Tempoverlauf (Anteil der Einstellung -> Quellbild), Ausschnitt je Quellbild, Maßstab, Farbabgleich."""
import os, numpy as np
os.chdir(os.path.dirname(os.path.abspath(__file__)))
FPS, N, W, H = 30, 750, 1080, 1920
B = lambda b: min(N, int(round(b * 60 / 115 * FPS)))
IRL, L = '../irland/work/irl', '../land-of-green/work/'
FULL = W / 405
SHOTS = [  # b0, b1, Ordner, [(Anteil, Bild)], {Bild: (x, y)}, Maßstab, (Helligkeit, Sättigung, Wärme)
    (0, 5, IRL, [(0, 1462), (1, 1511)], {1462: (690, 360), 1490: (600, 360), 1511: (470, 360)}, FULL, (1.0, .92, 0)),
    (5, 9, IRL, [(0, 292), (1, 345)], {292: (675, 360)}, FULL, (.98, .95, 0)),
    (9, 12, L + 'reihe', [(0, 62), (1, 90)], {62: (680, 395), 90: (690, 400)}, 3.3, (1.0, 1.05, 0)),
    (12, 16, IRL, [(0, 1508), (.55, 1524), (1, 1550)], {1508: (440, 360), 1518: (470, 360), 1530: (640, 360), 1553: (700, 360)}, FULL, (1.05, .92, 0)),
    (16, 20, L + 'anlieger', [(0, 32), (.3, 50), (.72, 62), (1, 77)], {32: (650, 360), 46: (650, 360), 56: (680, 360), 66: (675, 360), 77: (620, 360)}, FULL, (.86, 1.0, 1)),
    (20, 22, L + 'reihe', [(0, 193), (1, 214)], {193: (690, 330), 214: (706, 330)}, 4.3, (1.0, 1.05, 0)),
    (22, 24, IRL, [(0, 926), (1, 952)], {926: (640, 360)}, FULL, (1.0, .95, 0)),
    (24, 28, L + 'anlieger', [(0, 148), (.3, 161), (.75, 173), (1, 179)], {148: (575, 360), 161: (580, 360), 171: (660, 360), 181: (700, 360), 189: (690, 360)}, FULL, (.86, 1.0, 1)),
    (28, 30, IRL, [(0, 1424), (1, 1449)], {1424: (1040, 360), 1434: (1077, 360)}, FULL, (1.1, .95, 0)),
    (30, 32, L + 'wald', [(0, 152), (1, 186)], {152: (650, 360)}, FULL, (1.12, .9, 1)),
    (32, 33, IRL, [(0, 772), (1, 790)], {772: (690, 360)}, FULL, (1.0, .92, 0)),
    (33, 34, L + 'reihe', [(0, 218), (1, 230)], {218: (722, 326), 230: (697, 318)}, 4.3, (1.0, 1.05, 0)),
    (34, 35, L + 'anlieger', [(0, 118), (1, 135)], {118: (610, 360)}, FULL, (.86, 1.0, 1)),
    (35, 36, IRL, [(0, 1533), (1, 1549)], {1533: (660, 360)}, FULL, (1.05, .92, 0)),
    (36, 43, IRL, [(0, 1688), (.35, 1722), (.8, 1754), (1, 1776)], {1688: (650, 360), 1704: (672, 360), 1726: (690, 360), 1748: (722, 360), 1776: (765, 360)}, FULL, (1.0, .95, 0)),
    (43, 48, IRL, [(0, 30), (1, 100)], {30: (760, 360), 100: (560, 360)}, FULL, (1.0, .92, 0)),
]
def when(s, f):
    """Quellbild (gebrochen) zu Filmbild f, weich zwischen den Stützstellen."""
    from scipy.interpolate import PchipInterpolator
    a, b = B(s[0]), B(s[1]); p = np.array(s[3], 'f8'); return float(PchipInterpolator(p[:, 0], p[:, 1])((f - a) / max(1, b - a)))
def where(s, t):
    from scipy.interpolate import PchipInterpolator
    k = sorted(s[4]); P = np.array([s[4][q] for q in k], 'f8')
    return tuple(P[0]) if len(k) == 1 else tuple(PchipInterpolator(k, P[:, j])(np.clip(t, k[0], k[-1])) for j in (0, 1))
def box(s):
    """Quellbereich, der über die ganze Einstellung gebraucht wird."""
    P = np.array(list(s[4].values()), 'f8'); hw, hh = W / 2 / s[5] + 6, H / 2 / s[5] + 6; x0, y0 = P.min(0) - (hw, hh); x1, y1 = P.max(0) + (hw, hh)
    return max(0, int(x0)), max(0, int(y0)), min(1280, int(np.ceil(x1))), min(720, int(np.ceil(y1)))
