#!/usr/bin/env python3
"""Atlantik: Surf und Trail, 25 s, 1080 x 1920, 30 B/s, 115 bpm. film.py still <Bilder...> | film.py render [von bis]"""
import sys, subprocess, functools, numpy as np, cv2
from schnitt import *
import typo
cv2.setNumThreads(1)
@functools.lru_cache(4)
def pic(k, i): return cv2.imread(f'work/sr/{k:02d}/{i:04d}.jpg')
def crop(k, i, t):
    s = SHOTS[k]; im = pic(k, i); x0, y0, x1, y1 = box(s); g = im.shape[1] / (x1 - x0); cx, cy = where(s, t); z = s[5] / g
    if k == len(SHOTS) - 1: z *= 1.06; cy -= 20.4  # hält den Helm am unteren Rand aus dem Bild
    M = np.float32([[z, 0, W / 2 - z * g * (cx - x0)], [0, z, H / 2 - z * g * (cy - y0)]]); return cv2.warpAffine(im, M, (W, H), flags=cv2.INTER_CUBIC if z > 1 else cv2.INTER_AREA, borderMode=cv2.BORDER_REFLECT_101)
GX, GY = np.meshgrid(np.arange(W, dtype='f4'), np.arange(H, dtype='f4'))
@functools.lru_cache(2)
def flow(k, i, t):
    a, b = (cv2.resize(cv2.cvtColor(crop(k, j, t), cv2.COLOR_BGR2GRAY), (W // 4, H // 4), interpolation=cv2.INTER_AREA) for j in (i, i + 1)); d = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    return tuple(cv2.resize(cv2.GaussianBlur(q, (0, 0), 1.5), (W, H)) * 4 for q in (d.calc(a, b, None), d.calc(b, a, None)))
def shot(k, f):
    t = when(SHOTS[k], f); i = int(t); u = t - i
    if u < .06: return crop(k, i, t)
    if u > .94: return crop(k, i + 1, t)
    p, q = flow(k, i, t); a, b = crop(k, i, t).astype('f4'), crop(k, i + 1, t).astype('f4')
    r = lambda im, v, w: cv2.remap(im, GX + v[..., 0] * w, GY + v[..., 1] * w, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT_101)
    ra, rb = r(a, p, -u), r(b, q, -(1 - u))
    if cv2.resize(np.abs(ra - rb).mean(2), (108, 192), interpolation=cv2.INTER_AREA).mean() > 11: return (a if u < .5 else b).astype('u1')  # Bewegung zu schnell: echtes Bild statt Schlieren
    return np.clip(ra * (1 - u) + rb * u, 0, 255).astype('u1')
VIG = (1 - .2 * np.clip(np.hypot((GX / W - .5) * .9, GY / H - .5) * 1.5 - .25, 0, 1) ** 1.5)[..., None]
def grade(im, g, sat, warm):
    """Ein Look für alle Quellen: weiche Kurve, kühle Schatten, warme Lichter, ruhige Grüntöne."""
    x = im.astype('f4') / 255; x = np.clip(x, 0, 1) ** (1 / g); y = (x @ np.float32([.114, .587, .299]))[..., None]
    if warm: x = y + (x - y) * (1 + .12 * (1 - y)); x = x * np.float32([.97, .985, 1.02])
    exg = np.clip(x[..., 1:2] - np.maximum(x[..., 0:1], x[..., 2:3]), 0, .3) / .3; x = y + (x - y) * (sat - .3 * exg)
    x = x + .055 * np.sin((x - .5) * 2 * np.pi) * (x > 0); x = x * .955 + .018
    sh, hi = (1 - y) ** 3, y ** 2; x = x + sh * np.float32([.022, .008, -.014]) + hi * np.float32([-.022, .002, .016])
    hl = np.clip(cv2.resize(x, (W // 8, H // 8), interpolation=cv2.INTER_AREA) - .72, 0, 1); x = x + .32 * cv2.resize(cv2.GaussianBlur(hl, (0, 0), 7), (W, H)) * (1 - np.clip(x, 0, 1))
    return x * VIG
def grain(f): r = np.random.default_rng(f); n = r.normal(0, 1, (H * 2 // 3, W * 2 // 3)).astype('f4'); return cv2.resize(n, (W, H), interpolation=cv2.INTER_CUBIC)[..., None] * .013
def title(x, f):
    t = f - B(44); a = np.clip(t / 16, 0, 1); a = a * a * (3 - 2 * a)
    if a <= 0: return x
    typo.F = 'assets/Archivo.ttf'; tr = 14 + 16 * (1 - np.clip(t / 45, 0, 1)) ** 3; L, w = typo.word(typo.F, 'Land of Green', (('wdth', 108.), ('wght', 480)), round(tr, 1)); s = .073
    m = typo.draw(np.zeros((H * 3, W * 3), 'u1'), [[(c * s + ((W - w * s) / 2, 640)) * 3 for c in l] for l in L]); m = cv2.resize(m, (W, H), interpolation=cv2.INTER_AREA).astype('f4')[..., None] / 255
    sh = cv2.GaussianBlur(m, (0, 0), 18)[..., None]; x = x * (1 - .22 * a * np.clip(sh * 2.2, 0, 1)); return x * (1 - m * a) + np.float32([.945, .97, .985]) * m * a
def frame(f):
    k = [i for i, s in enumerate(SHOTS) if f >= B(s[0])][-1]; x = grade(shot(k, f), *SHOTS[k][6])
    if k == len(SHOTS) - 1: x = x * (1 - .38 * np.clip(1 - GY / 1000, 0, 1) ** .8)[..., None]; x = title(x, f)
    x = x + grain(f); x = x * np.clip((N - 1 - f) / 13, 0, 1); return np.clip(x * 255 + .5, 0, 255).astype('u1')
if __name__ == '__main__':
    from multiprocessing import Pool
    if sys.argv[1] == 'still':
        fs = [int(x) for x in sys.argv[2:]]
        with Pool(4) as p: im = p.map(frame, fs, 1)
        im = [cv2.putText(cv2.resize(i, (324, 576), interpolation=cv2.INTER_AREA), str(f), (8, 24), 0, .7, (0, 255, 255), 2) for i, f in zip(im, fs)]
        n = 7; im += [np.zeros_like(im[0])] * (-len(im) % n); cv2.imwrite('out/stills.jpg', np.vstack([np.hstack(im[i:i + n]) for i in range(0, len(im), n)]))
    else:
        a, b = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (0, N)
        w = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', f'out/part-{a:03d}.mp4'], stdin=subprocess.PIPE)
        with Pool(4) as p:
            for im in p.imap(frame, range(a, b), 6): w.stdin.write(im.tobytes())
        w.stdin.close(); sys.exit(w.wait())
