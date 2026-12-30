#!/usr/bin/env python3
"""Morgens Welle. Mittags Wald. 25 s, 1080 x 1920, 24 fps.
  film.py still 12 100 200 ...   Einzelbilder als Kontaktbogen (out/stills.jpg)
  film.py render                 out/picture.mp4 (ohne Ton)
"""
import json, os, subprocess, sys, zlib
from functools import lru_cache
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
cv2.setNumThreads(1)
os.chdir(os.path.dirname(os.path.abspath(__file__)))
W, H, FPS, N = 1080, 1920, 24, 600
BEAT = 60 / 115 * FPS                       # South Waves: 115 BPM
B = lambda b: round(b * BEAT)
CLIPS = json.load(open('clips.json'))
PAPER = np.array([214, 235, 248], 'f4')     # BGR
CORAL, INK, SEA = (78, 98, 238), (62, 38, 24), (150, 128, 28)

clamp = lambda x, a=0., b=1.: max(a, min(b, x))
ease = lambda x: (lambda t: t * t * (3 - 2 * t))(clamp(x))
out3 = lambda x: 1 - (1 - clamp(x)) ** 3
def rng(*k): return np.random.default_rng(zlib.crc32(repr(tuple(int(v) if not isinstance(v, str) else v for v in k)).encode()))

# ---------- Quelle: Bild, Ausschnitt, Farbe
@lru_cache(8)
def raw(name, i):
    d = f'work/{name}'; n = len(os.listdir(d))
    return cv2.imread(f'{d}/{int(clamp(i, 0, n - 1)) + 1:04d}.jpg')

def crop(im, cx, cy, z, w=W, h=H, rot=0.):
    """z = 1: Bildhöhe füllt die Zielhöhe (bzw. Breite, wenn das Ziel breiter ist). Bleibt immer im Bild."""
    ih, iw = im.shape[:2]; s = max(h / ih, w / iw) * z
    pad = abs(rot) * 9 / s
    cx = clamp(cx, w / 2 / s + pad, iw - w / 2 / s - pad); cy = clamp(cy, h / 2 / s + pad, ih - h / 2 / s - pad)
    M = cv2.getRotationMatrix2D((cx, cy), rot, s); M[:, 2] += (w / 2 - cx, h / 2 - cy)
    o = cv2.warpAffine(im, M, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
    return cv2.addWeighted(o, 1.45, cv2.GaussianBlur(o, (0, 0), 1.7), -.45, 0).astype('f4')

def path(t, pts):
    ts = [p[0] for p in pts]; return [float(np.interp(t, ts, [p[k] for p in pts])) for k in range(1, len(pts[0]))]

def shot(name, t, pts, z=1., gain=1., gamma=1., warm=0., **k):
    """t = Zeit im Originalclip; pts = [(t, x, y), ...] folgt dem Motiv."""
    im = raw(name, round((t - CLIPS[name][1]) * 23.976))
    x, y = path(t, pts); o = crop(im, x, y, z, **k)
    o = 255 * np.clip(o / 255 * gain, 0, 1) ** gamma
    if warm: o *= np.array([1 - .16 * warm, 1, 1 + .1 * warm], 'f4')
    return o

T_TRACK = [(2.8, 830, 440), (4, 1110, 430), (5, 1020, 440), (6, 1170, 450), (6.5, 1160, 470), (7, 1190, 470), (7.5, 1272, 460)]
T_AERIAL = [(7.5, 1090, 690), (8, 1000, 700), (8.5, 912, 720), (9, 870, 800), (9.5, 790, 850), (10, 770, 830), (11, 560, 800)]
T_STUNT = [(.2, 1040, 540), (.75, 1080, 540), (1, 1000, 540), (2.4, 1010, 540)]
T_NEON = [(1, 780, 520), (1.7, 870, 520), (1.97, 960, 520), (2.23, 1130, 540), (2.37, 1260, 560), (2.5, 1450, 560), (2.9, 1700, 560)]
T_PLAT = [(2.2, 430, 540), (2.8, 390, 540), (3, 320, 540), (3.2, 400, 540), (3.4, 450, 540), (3.6, 660, 540), (3.8, 700, 540), (4.6, 640, 560)]
T_ROCKS = [(4.4, 1500, 500), (5.2, 1560, 520), (5.42, 1470, 560), (5.63, 1290, 560), (5.85, 960, 560), (6.07, 780, 560), (6.8, 500, 560)]
T_RAMP = [(.3, 500, 540), (.7, 800, 540), (1, 1130, 540), (1.5, 1360, 540), (1.75, 900, 540), (2, 900, 540), (2.25, 1040, 540), (2.5, 1140, 540), (3.3, 1240, 540)]
C = lambda x, y=540: [(0, x, y), (99, x, y)]

# ---------- Analoge Effekte
@lru_cache(1)
def tex():
    g = np.random.default_rng(7)
    gr = []
    for s in (1.0, 2.1):
        n = cv2.GaussianBlur(g.normal(0, 1, (H // 1 + 256, W + 256)).astype('f4'), (0, 0), s); gr.append(n / n.std())
    grain = .65 * gr[0] + .5 * gr[1]
    y, x = np.mgrid[0:H, 0:W].astype('f4'); r = np.hypot((x - W / 2) / (W * .78), (y - H / 2) / (H * .66))
    return grain, (1 - .42 * np.clip(r - .35, 0, 1) ** 1.6)[..., None], x, y

def leak(img, amt, f, side=1, hue=0.):
    """Lichteinfall: warme Schlieren vom Rand, im Negativ-Multiplikationsmodus."""
    if amt <= .005: return img
    y, x = np.mgrid[0:H // 8, 0:W // 8].astype('f4') / np.array([[[H / 8]], [[W / 8]]], 'f4')
    x = x if side > 0 else 1 - x
    p = f * .11
    e = np.exp(-((x - .12 * np.sin(y * 4 + p) - .35 * amt + .25) / (.22 + .38 * amt)) ** 2)
    e2 = np.exp(-((x - .3 - .2 * np.sin(y * 2.4 - p * .8)) / .17) ** 2) * .55
    col = e[..., None] * np.array([40 + 90 * hue, 105, 255], 'f4') + e2[..., None] * np.array([120, 60, 255], 'f4') * .8
    c = cv2.resize(col, (W, H), interpolation=cv2.INTER_CUBIC) * amt * 1.25
    return 255 - (255 - np.clip(img, 0, 255)) * (255 - np.clip(c, 0, 255)) / 255

def grade(o):
    x = np.clip(o / 255, 0, 1); l = x.mean(2, keepdims=True)
    x = l + (x - l) * .9
    x = x * x * (3 - 2 * x) * .5 + x * .5                                   # S-Kurve
    x = x * np.array([.80, .885, .95], 'f4') + np.array([.10, .066, .052], 'f4')  # angehobenes Schwarz, cremeweiß
    x += (1 - l) ** 2 * np.array([.022, .012, -.012], 'f4') + l ** 2 * np.array([-.035, .0, .03], 'f4')
    return x * 255

def halation(o):
    s = cv2.resize(o, (W // 6, H // 6), interpolation=cv2.INTER_AREA)
    h = np.clip(s.min(2) - 196, 0, 60) / 60; h = cv2.GaussianBlur(h, (0, 0), 7)
    h = cv2.resize(h, (W, H))[..., None] * np.array([18, 44, 120], 'f4') * .75
    return 255 - (255 - np.clip(o, 0, 255)) * (255 - h) / 255

def split_rgb(o, px):
    if px < 1: return o
    p = int(px); r = o.copy(); r[:, p:, 2] = o[:, :-p, 2]; r[:, :p, 2] = o[:, :1, 2]; r[:, :-p, 0] = o[:, p:, 0]; r[:, -p:, 0] = o[:, -1:, 0]; return r

def dust(o, f):
    g = rng('dust', f); L = Image.new('L', (W, H), 0); d = ImageDraw.Draw(L)
    for _ in range(g.integers(1, 6)):
        x, y, r = g.integers(0, W), g.integers(0, H), g.uniform(1.5, 5); d.ellipse((x, y, x + r, y + r * g.uniform(.6, 1.8)), fill=int(g.uniform(120, 230)))
    if g.random() < .16:
        x, y = g.integers(100, W - 100), g.integers(100, H - 100); a = g.uniform(0, 6)
        d.arc((x, y, x + g.integers(40, 110), y + g.integers(40, 110)), a * 57, a * 57 + g.integers(70, 200), fill=190, width=2)
    sx = int(W * (.27 + .02 * np.sin(f * .3)))
    if (f // 9) % 4 == 1: d.line((sx, 0, sx + 3, H), fill=70, width=2)
    m = np.asarray(L, 'f4')[..., None] / 255; return o + (np.array([225, 240, 250]) - o) * m * .8

@lru_cache(4)
def gate_mask(m=26, r=64):
    k = Image.new('L', (W * 2, H * 2), 0); ImageDraw.Draw(k).rounded_rectangle((m * 2, m * 2, (W - m) * 2, (H - m) * 2), r * 2, fill=255)
    return cv2.GaussianBlur(np.asarray(k.resize((W, H), Image.LANCZOS), 'f4') / 255, (0, 0), 1.6)[..., None]

def finish(o, f, gate=0., raw_paper=False):
    grain, vig, _, _ = tex(); g = rng('g', f)
    if not raw_paper: o = halation(grade(o)) * vig
    o = o * (1 + .022 * np.sin(f * 2.1) * np.sin(f * .77))                  # Lampenflackern
    a, b = g.integers(0, 256, 2); n = grain[a:a + H, b:b + W, None]
    l = o.mean(2, keepdims=True) / 255
    o = o + n * (6 + 13 * (1 - np.abs(2 * l - 1)))
    o = dust(o, f)
    if gate: o = o * (1 - gate + gate * gate_mask()) + np.array([20, 15, 14]) * gate * (1 - gate_mask())
    dx, dy = g.normal(0, 1.1, 2)                                             # Bildstandsfehler
    return cv2.warpAffine(np.clip(o, 0, 255).astype('u1'), np.float32([[1.006, 0, dx - 3], [0, 1.006, dy - 6]]), (W, H), borderMode=cv2.BORDER_REPLICATE)

def slip(a, b, p):
    """Film springt im Bildfenster: a wird nach oben hinausgezogen, b folgt, Steg dazwischen."""
    bar = 56; T = np.concatenate([a, np.full((bar, W, 3), 18, 'f4'), b]); y = int(out3(p) * (H + bar)); y = min(y, H + bar)
    v = T[y:y + H]; k = int((1 - p) * 90)
    return cv2.blur(v, (1, k * 2 + 1)) if k > 1 else v

# ---------- Schrift: Buchstaben bewegen sich wie das Gelände
@lru_cache(8)
def font(s): return ImageFont.truetype('assets/BricolageGrotesque-700.ttf', s)
def text(o, s, f, f0, f1, mode, y=1420, size=132, color=(255, 246, 226), sh=.5):
    """f0..f1 = sichtbar. mode: wave | hop | both | set"""
    if not f0 <= f < f1: return o
    ft = font(size); full = ft.getlength(s); x0 = (W - full) / 2; t = (f - f0) / FPS
    L = Image.new('L', (W, H), 0); mid = len(s) // 2
    for i, ch in enumerate(s):
        u = t - i * .028
        if ch == ' ' or u < 0: continue
        cx = x0 + ft.getlength(s[:i + 1]) - ft.getlength(ch); a = 0.; dy = (1 - out3(u / .22)) * 70
        amp = .28 + .72 * np.exp(-u * 1.5)
        m = mode if mode != 'both' else ('wave' if i < s.index(' ') else 'hop')
        if m == 'wave': ph = i * .55 - t * 5.2; dy += -34 * amp * np.sin(ph); a = 11 * amp * np.cos(ph)
        if m == 'hop':
            q = (t * 1.917 - i * .07) % 2; q = q / .8 if q < .8 else None     # ein Hüpfer alle zwei Beats
            if q is not None: dy -= 74 * amp * 4 * q * (1 - q); a = 13 * amp * (2 * q - 1)
        bb = ft.getbbox(ch); w, h = int(ft.getlength(ch)) + 80, size * 2
        g = Image.new('L', (w, h), 0); ImageDraw.Draw(g).text((40, size * .4), ch, font=ft, fill=255)
        if abs(a) > .05: g = g.rotate(-a, Image.BICUBIC, center=(w / 2, size * 1.2))
        px, py = cx - 40, y - size * .9 + dy
        g = g.transform((w + 1, h + 1), Image.AFFINE, (1, 0, -(px % 1), 0, 1, -(py % 1)), Image.BICUBIC)
        L.paste(255, (int(px // 1), int(py // 1)), g)
    m = np.asarray(L, 'f4') / 255
    if sh: b = cv2.resize(cv2.GaussianBlur(cv2.resize(m, (W // 6, H // 6)), (0, 0), 6), (W, H)); o = o * (1 - np.clip(b * 1.5, 0, 1) * sh)[..., None]
    return o * (1 - m[..., None]) + np.array(color[::-1], 'f4') * m[..., None]

# ---------- Sticker und Risodruck
@lru_cache(4)
def sticker(name, size, border=11, plain=False):
    c = cv2.imread(f'assets/{name}.png', -1); a = c[..., 3]; ys, xs = np.where(a > 60)
    c = c[max(0, ys.min() - 4):ys.max() + 5, max(0, xs.min() - 4):xs.max() + 5]; k = size / c.shape[0]
    c = cv2.resize(c, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC); p = border * 3 + 10
    c = cv2.copyMakeBorder(c, p, p, p, p, cv2.BORDER_CONSTANT); a = np.clip((c[..., 3:].astype('f4') - 40) / 175, 0, 1)
    x = c[..., :3].astype('f4'); x = 255 * np.clip(x / 255 * 1.25, 0, 1) ** (.72 if name == 'bike' else .85)
    l = x.mean(2, keepdims=True); x = np.clip(l + (x - l) * 1.45, 0, 255)
    d = cv2.dilate((a[..., 0] > .35).astype('u1') * 255, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (border * 2 + 1,) * 2))
    d = cv2.morphologyEx(d, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (border * 2 + 1,) * 2))
    d = np.clip((cv2.GaussianBlur(d.astype('f4') / 255, (0, 0), 2) - .3) * 2.5, 0, 1)[..., None]
    return x * a + np.array([232, 244, 250]) * (1 - a), d

def stick(o, name, size, cx, cy, rot=0., shadow=.5):
    x, d = sticker(name, size); h, w = d.shape[:2]
    M = cv2.getRotationMatrix2D((w / 2, h / 2), rot, 1); M[:, 2] += (cx - w / 2, cy - h / 2)
    X = cv2.warpAffine(x.astype('f4'), M, (W, H), flags=cv2.INTER_LINEAR); D = cv2.warpAffine(d.astype('f4'), M, (W, H))
    S = cv2.GaussianBlur(cv2.warpAffine(D, np.float32([[1, 0, 12], [0, 1, 18]]), (W, H)), (0, 0), 9) * shadow
    o = o * (1 - S[..., None]); return o * (1 - D[..., None]) + X * D[..., None]

def riso(im, ink, ink2, jit=0):
    """Zweifarbdruck: Rasterpunkte in ink für die Tiefen, ink2 flächig für die Mitteltöne, leicht versetzt."""
    _, _, x, y = tex(); l = cv2.GaussianBlur(im.mean(2), (0, 0), 3) / 255
    l = np.clip((l - np.percentile(l[::8, ::8], 4)) / (np.percentile(l[::8, ::8], 96) - np.percentile(l[::8, ::8], 4) + 1e-3), 0, 1)
    def dots(v, ang, c): a = np.deg2rad(ang); u = (x * np.cos(a) + y * np.sin(a)) * np.pi / c; w = (-x * np.sin(a) + y * np.cos(a)) * np.pi / c; return np.clip(((np.cos(u) * np.cos(w) + 1) / 2 - v) * 7 + .5, 0, 1)
    A = dots(.04 + .96 * l ** .8, 38, 13)[..., None]; Bm = dots(np.clip(l * 1.5 - .45, 0, 1), 12, 13); Bm = np.roll(Bm, (5 + jit, -6), (0, 1))[..., None]
    P = np.broadcast_to(PAPER, im.shape); p = P * (1 - Bm * .92) + P * np.array(ink2) / 255 * Bm * .92
    return p * (1 - A * .9) + p * np.array(ink) / 255 * A * .9

def doodle(o, f, cx, cy, r0, r1, p, color=(255, 246, 226), n=17, seed=1):
    """Gekritzelte Strahlen um das Motiv, alle drei Bilder neu gezeichnet."""
    L = Image.new('L', (W, H), 0); d = ImageDraw.Draw(L); g = rng('d', f // 3, seed); s = rng('s', seed)
    for i in range(n):
        a = i / n * 2 * np.pi + s.uniform(-.08, .08); q = clamp(p * 1.7 - s.uniform(0, .6)); R = r1 * s.uniform(.85, 1.12)
        if q <= 0: continue
        pts = [(cx + np.cos(a) * r + g.normal(0, 3), cy + np.sin(a) * r * 1.12 + g.normal(0, 3)) for r in np.linspace(r0, r0 + (R - r0) * q, 5)]
        d.line(pts, fill=255, width=9, joint='curve')
        for e in (pts[0], pts[-1]): d.ellipse((e[0] - 4, e[1] - 4, e[0] + 4, e[1] + 4), fill=255)
    m = np.asarray(L, 'f4')[..., None] / 255; return o * (1 - m) + np.array(color[::-1], 'f4') * m

def strip(panels, off):
    """Filmstreifen: 16:9-Bilder untereinander mit Perforation links und rechts."""
    ph, gap, m = 520, 26, 78; pw = W - 2 * m; o = np.full((H, W, 3), (22, 17, 16), 'f4'); step = ph + gap
    L = Image.new('L', (W, H), 0); d = ImageDraw.Draw(L)
    y = -(off % 91) - 91
    while y < H + 91:
        for x in (20, W - 20 - 38): d.rounded_rectangle((x, y, x + 38, y + 54), 11, fill=255)
        y += 91
    k = np.asarray(L, 'f4')[..., None] / 255; o = o * (1 - k) + np.array([188, 214, 232]) * k
    for i, p in enumerate(panels):
        y0 = int(i * step + 60 - off)
        if y0 >= H or y0 + ph <= 0: continue
        a, b = max(0, y0), min(H, y0 + ph); o[a:b, m:m + pw] = p()[a - y0:b - y0]
    return o

# ---------- Szenen. b = Beat, f = Bild, s = Sekunden seit Szenenbeginn
def sc_open(f, s): return shot('track', 4.85 + s, T_TRACK, 1.12 + .05 * s, warm=.4)
def sc_silh(f, s): return shot('silh', 10.52 + s, C(1235, 500), 1.25 + .1 * s, gain=1.15, warm=.5)
def sc_foam(f, s): return shot('foam', 4.6 + s, C(1000, 420), 1 + .5 * s ** 2, warm=.2, rot=-6 * s)
def sc_aerial(f, s): return shot('aerial', 8.98 + s, T_AERIAL, 1.5 + .35 * ease(s / 1.0), warm=.3)
def freeze(f, s, src, ink, ink2, name, size, cx, cy, r, seed):
    st = (f // 3)                                                           # Stop-Motion: Haltung wechselt alle 3 Bilder
    bg = riso(src, ink, ink2, jit=st % 3); pop = 1 + .16 * (1 - out3(s / .16)); wob = rng('w', st, seed).normal(0, 1, 3)
    bg = doodle(bg, f, cx, cy, r[0], r[1], out3((s - .08) / .3), seed=seed)
    if s < .5 / FPS: return src * .15 + np.array([235, 245, 250]) * .85     # Blitz
    return stick(bg, name, int(size * pop / 6) * 6, cx + wob[0] * 4, cy + wob[1] * 4, wob[2] * 1.3)
def sc_frz1(f, s): return freeze(f, s, shot('aerial', 10.0, T_AERIAL, 1.85), INK, (205, 190, 60), 'surf', 960, 540, 830, (520, 760), 3)
def sc_strip(f, s):
    k = s * FPS / BEAT; n = int(k); off = (n + out3((k - n) / .45)) * 546 - 546
    mk = lambda nm, t, p, z, **kw: (lambda: shot(nm, t, p, z, w=924, h=520, **kw))
    q = [mk('ride', 3.8 + s, C(1000, 560), 1.35), mk('track', 3.0 + s, T_TRACK, 1.5, warm=.3), mk('person', 11.0 + s, C(1060, 560), 1.35), mk('aerial', 8 + s, T_AERIAL, 1.6), mk('silh', 10.1 + s, C(1235, 520), 1.3, warm=.4), mk('ride', 4.6 + s, C(1050, 520), 1.6), mk('person', 12 + s, C(900, 560), 1.5)]
    return strip(q, off)
@lru_cache(1)
def skyline():
    """Oberkante des Bergs je Spalte und Bild, über Raum und Zeit geglättet, damit sie nicht aufreißt."""
    from scipy.ndimage import median_filter
    n = len(os.listdir('work/peak')); Y = []
    for i in range(n):
        g = cv2.GaussianBlur(raw('peak', i), (0, 0), 1.2).astype('f4').mean(2)   # Himmel ist glatt, Fels hat Kanten
        e = np.hypot(cv2.Sobel(g, cv2.CV_32F, 1, 0), cv2.Sobel(g, cv2.CV_32F, 0, 1)) > 22
        e = cv2.morphologyEx(cv2.morphologyEx(e.astype('u1'), cv2.MORPH_CLOSE, np.ones((13, 13))), cv2.MORPH_OPEN, np.ones((7, 7))); e[-1] = 1
        Y.append(e.argmax(0))
    Y = np.array(Y, 'f4'); return median_filter(Y, (9, 7), mode='nearest') + 2
def ridge(i):
    y = skyline()[int(clamp(i, 0, len(skyline()) - 1))]; g = np.arange(1080, dtype='f4')[:, None]
    return np.repeat((255 * np.clip(g - y[None] + .5, 0, 1))[..., None], 3, 2).astype('u1')
def sc_ridge(f, s):
    """Der Berg ist erst voller Wasser, dann wird er Fels."""
    i = round((16 + s * .9 - 15) * 23.976); z = 1.12 + .05 * s
    m = np.clip(crop(ridge(i), 985, 470, z) / 255, 0, 1); mt = crop(raw('peak', i), 985, 470, z)
    sea = shot('foam', 4.1 + s, C(900, 500), 1.15, warm=.1); p = ease((s - .85) / .75)
    sky = np.array([198, 222, 240], 'f4') * (1 - p) + mt * p
    return sky * (1 - m) + (sea * (1 - p) + mt * p) * m
def sc_stunt(f, s): return shot('stunt', .66 + s * .92, T_STUNT, 1.04, gain=1.45, gamma=.8, warm=.5)
def sc_neon(f, s): return shot('neon', 1.42 + s, T_NEON, 1.12, gain=1.9, gamma=.72, warm=.3)
def sc_plat(f, s): return shot('plat', 2.86 + s, T_PLAT, 1.0, gain=1.5, gamma=.78, warm=.5)
def sc_rocks(f, s): return shot('rocks', 5.12 + s, T_ROCKS, 1.0, gain=1.5, gamma=.78, warm=.6)
def sc_ramp(f, s): return shot('ramp', 1.42 + s, T_RAMP, 1.0, gain=1.5, gamma=.78, warm=.5)
def sc_frz2(f, s): return freeze(f, s, shot('ramp', 2.42, T_RAMP, 1.0, gain=1.5, gamma=.8), (70, 60, 20), CORAL, 'bike', 1240, 560, 850, (560, 800), 5)
def sc_split(f, s):
    h = 950; swap = s * FPS >= B(34) - B(32); u = s
    a = lambda: shot('track', 6.05 + u * .9, [(t, x, y + 95 * swap) for t, x, y in T_TRACK], 1.9, w=W, h=h, warm=.3)
    b = lambda: shot('rocks', 4.95 + u * .7, T_ROCKS, 1.25, w=W, h=h, gain=1.5, gamma=.78, warm=.5)
    x = (b(), a()) if swap else (a(), b()); return np.concatenate([x[0], np.full((20, W, 3), (190, 215, 232), 'f4'), x[1]])
def sc_collage(f, s):
    """Beides in einem Bild: der Biker springt über die Welle in die Sonne, der Surfer kreuzt darunter."""
    o = shot('sun', 15.5 + s, [(14, 860, 520), (19, 690, 520)], 1.18, gain=1.04, warm=.3); o[..., 1] = np.minimum(o[..., 1], o[..., 0] + .66 * np.maximum(o[..., 2] - o[..., 0], 0)); o[..., 0] = np.minimum(o[..., 0], .8 * o[..., 2]); o[..., 1] = np.minimum(o[..., 1], .95 * o[..., 2]); q = clamp(s / 2.05); st = int(f // 2) * 2
    g = rng('c', st).normal(0, 1, 4); e = q
    o = stick(o, 'surf', 470, -180 + 1130 * out3(s / 1.5) * .72, 1290 + 26 * np.sin(s * 4) + g[0] * 2, 8 * np.sin(s * 3.2) + g[1])
    x = 1180 - 640 * out3(s / 1.6); y = 1010 - 4 * 480 * (e * .62) * (1 - e * .62)
    return stick(o, 'bike', int(700 - 120 * e) // 8 * 8, x + g[2] * 2, y, 14 - 22 * e + g[3])
def sc_walk(f, s): return shot('walk', 7.75 + s, [(7, 880, 700), (9.3, 800, 720), (10.8, 720, 690)], 1.35 - .1 * s, gain=1.12, warm=.4)
def sc_end(f, s): return shot('shore', 4.5 + s, C(1010, 520), 1.08 + .015 * s, gain=1.08, warm=.4)

SCENES = [(0, sc_open), (4, sc_silh), (6, sc_foam), (8, sc_aerial), (10, sc_frz1), (12, sc_strip), (16, sc_ridge), (20, sc_stunt), (22, sc_neon), (24, sc_plat), (26, sc_rocks), (28, sc_ramp), (30, sc_frz2), (32, sc_split), (36, sc_collage), (40, sc_walk), (44, sc_end), (48, None)]
SLIPS = {12, 32}                     # Film springt
LEAKS = {8: 1, 16: -1, 20: 1, 36: -1, 40: 1, 44: -1}  # Lichteinfall über dem Schnitt
HITS = {4, 6, 8, 20, 22, 24, 26, 28, 34}          # kurzer Farbversatz auf dem Schlag

def scene(f):
    for k in range(len(SCENES) - 1):
        a, b = B(SCENES[k][0]), B(SCENES[k + 1][0])
        if a <= f < b or k == len(SCENES) - 2: return k, a, b
def frame(f):
    k, a, b = scene(f); bt, fn = SCENES[k]; s = (f - a) / FPS; o = fn(f, s); paper = fn in (sc_frz1, sc_frz2) and f > a
    if bt in SLIPS and f - a < 5: o = slip(SCENES[k - 1][1](a - 1, (a - 1 - B(SCENES[k - 1][0])) / FPS), o, (f - a + 1) / 5)
    if bt in HITS or f == B(34):
        d = f - (B(34) if f >= B(34) and bt == 32 else a)
        if d < 5: o = split_rgb(o, 26 * (1 - d / 5) ** 2)
    for lb, side in LEAKS.items():
        d = f - B(lb); amt = np.exp(-(d / 5.5) ** 2) if d < 0 else np.exp(-(d / 8.5) ** 2); o = leak(o, .95 * amt, f, side)
    o = leak(o, .13 + .07 * np.sin(f * .05), f, 1 if (f // 200) % 2 == 0 else -1) if not paper else o
    gate = 1. if f < B(4) or f >= B(44) else 0.
    if f < 3: o = np.full_like(o, [(225, 240, 250), (60, 90, 235), (30, 24, 22)][f])
    o = finish(o, f, gate, raw_paper=paper)
    o = o.astype('f4')
    o = text(o, 'Morgens Welle.', f, B(1), B(6), 'wave')
    o = text(o, 'Mittags Wald.', f, B(18), B(22), 'hop')
    o = text(o, 'Abends beides.', f, B(33) - 2, B(40), 'both', y=1640)
    o = text(o, 'Geh raus.', f, B(44) + 4, N, 'set', y=1330, size=150)
    return np.clip(o, 0, 255).astype('u1')

if __name__ == '__main__':
    from multiprocessing import Pool
    if sys.argv[1] == 'still':
        fs = [int(x) for x in sys.argv[2:]]
        with Pool(4) as p: im = p.map(frame, fs)
        im = [cv2.putText(cv2.resize(i, (324, 576), interpolation=cv2.INTER_AREA), str(f), (8, 24), 0, .7, (0, 255, 255), 2) for i, f in zip(im, fs)]
        n = 6; im += [np.zeros_like(im[0])] * (-len(im) % n); cv2.imwrite('out/stills.jpg', np.vstack([np.hstack(im[i:i + n]) for i in range(0, len(im), n)]))
    else:
        a, b = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (0, N)
        w = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', f'out/part-{a:03d}.mp4'], stdin=subprocess.PIPE)
        with Pool(4) as p:
            for im in p.imap(frame, range(a, b), 2): w.stdin.write(im.tobytes())
        w.stdin.close(); sys.exit(w.wait())
