#!/usr/bin/env python3
"""Land of Green: Reiseplakat in Bewegung. 26,4 s, 1080 x 1920, 30 B/s, 100 bpm (1 Schlag = 18 Bilder).
film.py still <Bilder...> | film.py render [von bis]"""
import os, sys, glob, subprocess, functools, numpy as np, cv2
os.chdir(os.path.dirname(os.path.abspath(__file__))); cv2.setNumThreads(1)
from typo import *
W, H, FPS, N, BT = 1080, 1920, 30, 792, 18
rgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (4, 2, 0))
CREAM, GREEN, WOOLY, SKY, MOOR = rgb('F4EFE2'), rgb('11402B'), rgb('EDAE1F'), rgb('A9D3E6'), rgb('C8DDB4')
TR = dict(np.load('work/track.npz')) if os.path.exists('work/track.npz') else None      # ganz laden, sonst stören sich die Prozesse
B = lambda b: int(round(b * BT))
ease = lambda x: 1 - (1 - np.clip(x, 0, 1)) ** 4
inout = lambda x: (lambda u: u * u * (3 - 2 * u))(np.clip(x, 0, 1))
CNT = {k: len(glob.glob(f'work/{k}/*.jpg')) for k in ('auto', 'anlieger', 'schafe', 'wald', 'welle', 'reihe', 'womo', 'kuppe', 'hang')}
LUT = np.clip(255 * (lambda x: x + .045 * np.sin((x - .5) * 2 * np.pi) + .008)(np.linspace(0, 1, 256)), 0, 255).astype('u1')
def grade(im, gain=1., sat=1.14):
    o = im.astype('f4') / 255; o = 255 * o ** (1 / gain ** 1.6); y = o @ np.array([.114, .587, .299], 'f4'); o = y[..., None] + (o - y[..., None]) * sat; return cv2.LUT(np.clip(o, 0, 255).astype('u1'), LUT)
@functools.lru_cache(12)
def src(k, i): return cv2.imread('work/foto.jpg' if k == 'foto' else f'work/{k}/{int(np.clip(i, 1, CNT[k])):04d}.jpg')
def cut(im, cx, cy, s, w, h, T=None, gain=1., sat=1.14):
    """Ausschnitt w x h um (cx, cy) im Maßstab s; T: Bild -> Bezugsbild vorher ausgleichen."""
    M = np.array([[s, 0, w / 2 - s * cx], [0, s, h / 2 - s * cy], [0, 0, 1.]])
    if T is not None: M = M @ np.linalg.inv(T)
    o = cv2.warpPerspective(im, M, (w, h), flags=cv2.INTER_AREA if s < .7 else cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT_101)
    if s > 1.2: o = cv2.addWeighted(o, 1.55, cv2.GaussianBlur(o, (0, 0), s * .9), -.55, 0)
    return grade(o, gain, sat)
def flat(c, h=H): return np.full((h, W, 3), c, 'u1')
def mix(a, b, m): m = m[..., None].astype('f4') / 255; return (a * (1 - m) + np.asarray(b, 'f4') * m + .5).astype('u1')
def blank(): return np.zeros((H, W), 'u1')
def mv(L, s=1., c=(0, 0), d=(0, 0)): return [[(k - c) * s + c + d for k in l] for l in L]
def rise(L, t, dist, gap=4, dur=13): return [[k + (0, dist * (1 - ease((t - i * gap) / dur))) for k in l] for i, l in enumerate(L)]

# --- 0 Titel: drei Zeilen als Fenster, Höhen wandern von Zeile zu Zeile, dann durch das o hindurch
HTS = [(455, 420, 205), (250, 440, 390), (455, 235, 390), (300, 390, 390), (455, 330, 295)]
ROWS = {'LAND': [('auto', 560, 700, 1.), ('hang', 620, 300, 1.6), ('womo', 500, 330, 1.7), ('reihe', 640, 330, 1.7), ('auto', 560, 760, 1.)],
        'of': [('foto', 960, 1650, .6), ('foto', 960, 1650, .6), ('auto', 420, 1100, 1.), ('auto', 420, 1100, 1.), ('auto', 420, 1100, 1.)],
        'GREEN': [('kuppe', 700, 610, 1.7), ('anlieger', 900, 420, 1.7), ('womo', 480, 520, 1.7), ('kuppe', 700, 600, 1.7), ('anlieger', 900, 420, 1.7)]}
OFF = {'auto': 0, 'anlieger': 40, 'wald': 60, 'womo': 20, 'hang': 60, 'reihe': 90, 'kuppe': 1}
def title_rows(f):
    b = min(f // BT, 4); u = ease((f - b * BT) / 12); a, c = np.array(HTS[max(b - 1, 0)], 'f8'), np.array(HTS[b], 'f8'); h1, h2, h3 = a + (c - a) * (u if b else 1)
    gap = 40; y = (H - (h1 + h2 + h3 + 2 * gap)) / 2 - 10
    return line('LAND', 40, y + h1, 1000, h1), line('of', 40, y + h1 + gap + h2, h2 * 1.75, h2 * .92), line('GREEN', 40, y + h1 + h2 + h3 + 2 * gap, 1000, h3), (y, h1, h2, h3, gap)
def sc_title(f):
    A, O, G, (y, h1, h2, h3, gap) = title_rows(f); b = min(f // BT, 4); o = flat(CREAM); z = np.clip((f - 86) / 21, 0, 1); s = np.exp(3.75 * z ** 1.7) if z > 0 else 1.
    hole = min(split(O[0])[1], key=lambda c: -abs(area(c))); c = hole.mean(0); d = (np.array([W / 2, H / 2]) - c) * inout(z * 1.5)
    if z > 0: ins = blank(); fill(ins, (hole - c) * s + c + d, 255); under = sc_slow(f)
    for L, k, yc in ((A, 'LAND', y + h1 / 2), (O, 'of', y + h1 + gap + h2 / 2), (G, 'GREEN', y + h1 + h2 + 2 * gap + h3 / 2)):
        n, cx, cy, q = ROWS[k][b]; m = draw(blank(), mv(L, s, c, d)); v = inout(z * 2) if k == 'of' else 0; im = cut(src(n, OFF.get(n, 0) + f), cx + (W / 2 - cx) * v, (cy + (H / 2 - yc) / q) * (1 - v) + H / 2 * v, q, W, H, gain=1.12 if n != 'wald' else 1.35, sat=1.2)
        o = mix(o, im, m)
    return mix(o, under, ins) if z > 0 else o

# --- 1 SLOW: als Fahrbahnmarkierung auf der Straße, Schatten laufen darüber
def sc_slow(f):
    i = f + 1; im = grade(src('auto', i), 1.04); vp = TR['vp'][min(i, len(TR['vp']) - 1)]; t = (f - 108) / FPS
    near = 5.6 - 1.45 * t; L = line('SLOW', 0, 0, 1000, 460, 680, 70); m = blank(); P = []
    for l in L:
        q = []
        for c in l:
            c = np.concatenate([np.linspace(c[j], c[(j + 1) % len(c)], 14, endpoint=False) for j in range(len(c))])
            k = 1500 / np.maximum(near + 10.5 * (-c[:, 1] / 460), .35); q.append(np.stack([vp[0] + (-.42 + 1.36 * c[:, 0] / 1000) * k, vp[1] + k], 1))
        P.append(q)
    m = draw(m, P); m = cv2.GaussianBlur(m, (0, 0), .8); y = cv2.GaussianBlur(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY), (0, 0), 1.2).astype('f4'); ref = 105.
    paint = np.array(CREAM, 'f4') * np.clip(y / ref, .34, 1.06)[..., None]; paint = np.minimum(paint, 250); return mix(im, paint, (m * .93).astype('u1'))

# --- 2 TRAVELLING: steht in der Welt, die Kamera schwenkt daran entlang, das Wohnmobil verdeckt es
VAN = np.array([(680, 520), (684, 112), (698, 90), (720, 85), (722, 76), (800, 70), (806, 74), (850, 70), (856, 60), (926, 58), (932, 63), (1030, 55), (1045, 51), (1166, 98), (1203, 87), (1236, 100), (1248, 142), (1250, 520)], 'f8')
PLATE = np.array([(774, 384), (862, 386), (862, 422), (774, 420)], 'f8')
def tf(p, M): return cv2.perspectiveTransform(p[None], M)[0]
def sc_womo(f):
    i = 72 + 2 * (f - 180); T = TR['womo'][i]; im = src('womo', i).copy(); s, top = 2., 480; c0 = np.array([[640., 200.]]); dx = OFFX[i]; dy = OFFY[i]
    if -400 < dx < 700:
        m = np.zeros(im.shape[:2], 'u1'); fill(m, tf(PLATE, T), 255); m = cv2.GaussianBlur(cv2.dilate(m, np.ones((5, 5))), (0, 0), 1.5)[..., None] / 255.
        soft = cv2.GaussianBlur(im, (0, 0), 14); im = (im * (1 - m) + soft * m).astype('u1')
    o = flat(CREAM); pan = cut(im, 640, 360, s, W, 1440, gain=1.06); o[top:] = pan; m = blank()
    L = line('TRAVELLING', 0, 0, 4700, 470, 850); draw(m, [[k + ((-470 + dx - 640) * s + W / 2, top + (150 + dy) * s) for k in l] for l in L])
    if -900 < dx < 800: v = blank(); q = (tf(VAN, T) - (640, 0)) * s + (W / 2, top); fill(v, q, 255); m = cv2.min(m, 255 - v)
    return mix(o, GREEN, m)
if TR is not None:
    _d = [tf(np.array([[640., 200.]]), TR["womo"][i + 1] @ np.linalg.inv(TR["womo"][i]))[0] - (640, 200) for i in range(1, len(TR["womo"]) - 1)]
    _d = np.vstack([[0, 0], [0, 0], np.cumsum(_d, 0)]); _d -= _d[170]; OFFX, OFFY = _d[:, 0], _d[:, 1]

# --- 3 MOSS: Buchstaben stehen links und rechts am Weg, man fährt hindurch
def sc_moss(f):
    j = 62 + (f - 288); o = cut(src('wald', j), 640, 360, 2.67, W, H, gain=1.2, sat=1.); o = np.clip(cv2.GaussianBlur(o, (0, 0), 2.2) * np.array([.84, 1.02, .93]), 0, 255).astype('u1'); t = (f - 288) / BT; vx, vy = 540, 430
    for n in (3, 2, 1, 0):
        z = 1.25 + 1.0 * n - 1.02 * t
        if z < .16: continue
        k = 1 / z; L = line('MOSS'[n], 0, 0, 520, 640, 850); sd = -1 if n % 2 == 0 else 1; x = vx + sd * 330 * k - 260 * k; m = draw(blank(), [[c * k + (x, vy + 700 * k) for c in l] for l in L])
        o = mix(o, (np.array(CREAM) * (1 - .28 * np.clip((z - 1) / 3, 0, 1))), m)
    return o

# --- 4 Bilderband: drei Querformate übereinander, rückt auf jeden Schlag weiter
BAND = [('anlieger', 1, 1.05), ('welle', 60, 1.05), ('schafe', 150, 1.05), ('womo', 290, 1.05), ('anlieger', 108, 1.1), ('reihe', 205, 1.05), ('wald', 128, 1.25)]
def sc_band(f):
    t = f - 360; b = t // BT; p = b - 1 + ease((t - b * BT) / 11) if b else 0.; o = flat(CREAM); step, x = 632, 24 - p * 632
    for n, (k, i, g) in enumerate(BAND):
        y = int(round(x + n * step))
        if y > H or y < -608: continue
        im = cut(src(k, i + t), 640, 360, .85, W, 608, gain=g); a, e = max(0, y), min(H, y + 608); o[a:e] = im[a - y:e - y]
    return o

# --- 5 WOOL: die beiden O sind das Fernglas
def sc_wool(f):
    t = f - 432; z = inout((t - 14) / 34); h = 470 + 430 * z; L = []; g = 640 - 190 * z; x = 0; mid = []; base = H / 2 + h / 2
    for n, ch in enumerate('WOOL'):
        lc = loc(50 + (28 * z if ch == 'O' else 0), int(g)); q, w = word(F, ch, lc); k = h / cap(F, lc); L.append([c * k + (x, base) for c in q[0]]); mid.append((x, x + w * k)); x += w * k + 24 + 10 * z
    k = 1000 / x if z == 0 else 1.; c = (mid[1][1] + mid[2][0]) / 2; full = 1000 / WOOL0; e = full + (1 - full) * z; cx = x / 2 * (1 - z) + c * z
    L = [[(q - (cx, H / 2)) * e + (W / 2, H / 2) for q in l] for l in L]; o = mix(flat(WOOLY), GREEN, draw(blank(), L)); j = 52 + t
    sx, sy = np.interp(j, [52, 60, 90, 120], [585, 585, 588, 632]), np.interp(j, [52, 60, 90, 120], [190, 190, 200, 218])
    for i in (1, 2):
        a = max(split(L[i])[1], key=lambda c: abs(area(c))); m = blank(); fill(m, a, 255); x0, x1 = a[:, 0].min(), a[:, 0].max(); q = 1.7 + .9 * z
        im = cut(src('schafe', j), sx + (W / 2 - (x0 + x1) / 2) / q, sy, q, W, H, gain=1.05); o = mix(o, im, m)
    return o
WOOL0 = sum(word(F, ch, loc(50, 640))[1] for ch in 'WOOL') * 470 / cap(F, loc(50, 640)) + 72

# --- 6 SALT: steht hinter der Welle
KX = np.array([0, 200, 400, 500, 600, 640, 700, 760, 900, 960, 1100, 1280])
K0, K1 = np.array([440, 431, 420, 415, 408, 402, 396, 392, 388, 372, 360, 386]), np.array([464, 457, 441, 433, 424, 421, 417, 414, 409, 408, 406, 402])
def poster(im, cx, s, T, sky, col, L, gain=1., over=None, dy=0):
    """Foto unten bündig, Himmel als Farbfläche, Wort dazwischen. sky: Maske im Quellbild (255 = Himmel)."""
    top = H - int(720 * s); M = np.array([[s, 0, W / 2 - s * cx], [0, s, dy * s], [0, 0, 1.]])                              # Maske liegt schon im Bezugsbild
    a = cut(im, cx, 360 - dy, s, W, H - top, T, gain); q = cv2.warpPerspective(sky, M, (W, H - top), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    land = np.zeros((H, W, 3), 'u1'); land[top:] = a; k = np.zeros((H, W), 'u1'); k[top:] = 255 - q; bg = flat(col); wm = draw(blank(), L[0]); ph = mix(bg, land, k)
    front = k if over is None else np.vstack([np.zeros((top, W), 'u1'), cv2.warpPerspective(over, M, (W, H - top), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)])
    return mix(ph, L[1], cv2.min(wm, 255 - front))
def ride(L, base, t):
    """Jeder Buchstabe steht für sich auf der Linie base(x) und schaukelt leicht."""
    return [[k + (0, base(np.concatenate(l)[:, 0].mean()) + 7 * np.sin(t * .11 + n * .9)) for k in l] for n, l in enumerate(L)]
def sc_salt(f):
    t = f - 504; i = 98 + int(t * .8); im = src('reihe', i); u = (i - 100) / 58; yy, xx = np.mgrid[0:720, 0:1280].astype('f4'); hor = 82 - 4 * u - .0245 * xx
    sky = (np.clip(hor + .5 - yy, 0, 1) * 255).astype('u1'); cr = np.interp(xx[0], KX, K0 + (K1 - K0) * u); g = cv2.GaussianBlur(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY), (0, 0), .8).astype('f4')
    foam = ((yy > cr - 34) & ((g > 176) | ((g < 58) & (abs(xx - (650 + 70 * u)) < 34)))).astype('u1') * 255; over = cv2.max((np.clip(yy - cr + 1, 0, 1) * 255).astype('u1'), cv2.GaussianBlur(foam, (0, 0), .9))
    L = ride(line('SALT', 50, 0, 980, 470), lambda x: 336 + 2.1 * np.interp((x - W / 2) / 2.1 + 650 + 60 * u, KX, K0 + (K1 - K0) * u) + 26, t); L = rise(L, t, 560, 5, 16); return poster(im, 650 + 60 * u, 2.1, None, sky, WOOLY, (L, CREAM), 1.12, over)

# --- 7 STAY: geht hinter dem Hang auf
@functools.lru_cache(None)
def sky_mask(k):
    im = src(k, 1); b = cv2.GaussianBlur(im, (0, 0), 1.2).astype('f4'); m = np.zeros((720, 1280), 'u1')
    if k == 'hang':
        q = (b[..., 0] > 165).astype('u1'); n, lab = cv2.connectedComponents(cv2.morphologyEx(q, cv2.MORPH_OPEN, np.ones((3, 3)))); m = (lab == lab[8, 1100]).astype('u1') * 255
        e = np.array([(np.flatnonzero(m[:, x] == 0)[:1].tolist() or [0])[0] for x in range(1280)], 'f8') - 1.5; p = np.pad(e, 6, 'edge'); e = np.array([np.median(p[x:x + 13]) for x in range(1280)])
        e = np.convolve(np.pad(e, 3, 'edge'), np.ones(7) / 7, 'valid'); return (np.clip(e[None] - np.arange(720)[:, None] + .5, 0, 1) * 255).astype('u1')
    X = [0, 135, 140, 400, 540, 580, 600, 660, 700, 790, 800, 860, 900, 960, 1100, 1180, 1240, 1280]; Y = [325, 323, 321, 317, 314, 307, 301, 301, 292, 293, 300, 301, 297, 297, 295, 290, 284, 286]; base = np.interp(np.arange(1280), X, Y)
    y = b.mean(2); e = np.zeros(1280)
    for x in range(1280):
        a = int(base[x]) - 13; d = y[a:a + 26, x] - y[a + 3:a + 29, x] - .4 * abs(np.arange(26) - 11.5); e[x] = a + 1.5 + np.argmax(d)
    med = lambda v, n: np.median(np.lib.stride_tricks.sliding_window_view(np.pad(v, n, 'edge'), 2 * n + 1), 1); e = med(e, 4); e = np.convolve(np.pad(e, 2, 'edge'), np.ones(5) / 5, 'valid')
    return (np.clip(e[None] - 1 - np.arange(720)[:, None], 0, 1) * 255).astype('u1')
HL = lambda x: float((sky_mask('hang')[:, x] > 127).sum())
def sc_stay(f):
    t = f - 576; i = 76 + t; T = TR['hang'][i]; L = rise([[k + (0, 336 + 2.2 * HL(int((np.concatenate(l)[:, 0].mean() - W / 2) / 2.2 + 700)) + 48) for k in l] for l in line('STAY', 50, 0, 980, 460)], t, 620, 5, 18); return poster(src('hang', i), 700, 2.2, T, sky_mask('hang'), SKY, (L, GREEN), 1.0)

# --- 8 Schluss: die drei Zeilen stehen hinter dem Horizont
def sc_end(f):
    t = f - 648; i = 1 + t; T = TR['kuppe'][i]; u = ease((t - 36) / 20); h1, h3 = 170 + 135 * u, 330 - 20 * u; h2 = 190; gap = 30; base = 1034; y3 = base; y2 = base - h3 - gap; y1 = y2 - h2 - gap
    L = [[k + (0, 1000 * (1 - ease((t - n * 5) / 20))) for k in l] for n, R in enumerate((line('LAND', 50, y1, 980, h1), line('of', 50, y2, h2 * 1.75, h2 * .92), line('GREEN', 50, y3, 980, h3))) for l in R]
    return poster(src('kuppe', i), 760, 2.2, T, sky_mask('kuppe'), CREAM, (L, GREEN), 1.22, dy=16)

SC = [(0, sc_title), (108, sc_slow), (180, sc_womo), (288, sc_moss), (360, sc_band), (432, sc_wool), (504, sc_salt), (576, sc_stay), (648, sc_end)]
def frame(f): return [s for a, s in SC if f >= a][-1](f)

if __name__ == '__main__':
    from multiprocessing import Pool
    if sys.argv[1] == 'still':
        fs = [int(x) for x in sys.argv[2:]]
        with Pool(4) as p: im = p.map(frame, fs)
        im = [cv2.putText(cv2.resize(i, (324, 576), interpolation=cv2.INTER_AREA), str(f), (8, 24), 0, .7, (0, 0, 255), 2) for i, f in zip(im, fs)]
        n = 7; im += [np.zeros_like(im[0])] * (-len(im) % n); cv2.imwrite('out/stills.jpg', np.vstack([np.hstack(im[i:i + n]) for i in range(0, len(im), n)]))
    else:
        a, b = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (0, N)
        w = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', f'out/part-{a:03d}.mp4'], stdin=subprocess.PIPE)
        with Pool(4) as p:
            for im in p.imap(frame, range(a, b), 4): w.stdin.write(im.tobytes())
        w.stdin.close(); sys.exit(w.wait())
