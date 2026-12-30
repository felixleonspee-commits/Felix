#!/usr/bin/env python3
"""Kamerabewegung einmal vermessen: Wohnmobil-Schwenk als Kette von Ähnlichkeiten, Kuppe und Hang gegen ein ruhiges Bezugsbild."""
import os, glob, numpy as np, cv2
os.chdir(os.path.dirname(os.path.abspath(__file__)))
g = lambda k, i: cv2.imread(f'work/{k}/{i:04d}.jpg', 0)
def step(a, b, mask=None, hom=False):
    p = cv2.goodFeaturesToTrack(a, 900, .004, 8, mask=mask); q, s, _ = cv2.calcOpticalFlowPyrLK(a, b, p, None, winSize=(31, 31), maxLevel=5)
    r, s2, _ = cv2.calcOpticalFlowPyrLK(b, a, q, None, winSize=(31, 31), maxLevel=5); ok = (s[:, 0] & s2[:, 0] == 1) & (np.linalg.norm((p - r)[:, 0], axis=1) < 1)
    if hom: M, inl = cv2.findHomography(p[ok], q[ok], cv2.RANSAC, 1.5)
    else: M, inl = cv2.estimateAffinePartial2D(p[ok], q[ok], ransacReprojThreshold=2); M = np.vstack([M, [0, 0, 1]])
    return M, int(inl.sum()), len(p)
out = {}
n = len(glob.glob('work/womo/*.jpg')); T = np.zeros((n + 1, 3, 3)); R = 170; T[R] = np.eye(3); low = 9999
for d in (1, -1):
    i = R; a = g('womo', i)
    while 1 <= i + d <= n:
        b = g('womo', i + d); M, k, _ = step(a, b, hom=True); low = min(low, k); T[i + d] = M @ T[i]; a = b; i += d
out['womo'] = T; print('womo Inlier min', low, 'Versatz', [round(T[i][0, 2]) for i in (60, 100, 170, 230, 290)], 'Maßstab', [round(T[i][0, 0], 3) for i in (60, 170, 290)])
for k, box in (('kuppe', (0, 230, 1280, 330)), ('hang', (0, 0, 1280, 600))):
    n = len(glob.glob(f'work/{k}/*.jpg')); a = g(k, 1); m = np.zeros_like(a); x0, y0, x1, y1 = box; m[y0:y1, x0:x1] = 255
    if k == 'kuppe': m[:] = 0; m[260:300, 560:1280] = 255; m[500:, :] = 255
    T = np.array([np.eye(3)] * 2 + [step(a, g(k, i), m)[0] for i in range(2, n + 1)]); out[k] = T; print(k, 'max Versatz', np.abs(T[:, :2, 2]).max(0).round(1))
# Horizont der Kuppe: nur die ferne Bergkante zählt, sonst verschiebt die Parallaxe der Wiese die Maske
def edge(i): x = cv2.GaussianBlur(g('kuppe', i), (0, 0), 1.5).astype('f4'); return cv2.Sobel(x, cv2.CV_32F, 0, 1)
ref = edge(1); m = np.zeros((720, 1280), 'u1'); m[276:330, 540:1240] = 255; Mx = np.eye(2, 3, dtype='f4'); T = [np.eye(3)] * 2; lo = 1
for i in range(2, 160):
    cc, Mx = cv2.findTransformECC(ref, edge(i), Mx, cv2.MOTION_EUCLIDEAN, (3, 60, 1e-5), m, 5); lo = min(lo, cc); T.append(np.vstack([Mx, [0, 0, 1]]).astype('f8'))
out['kuppe'] = np.array(T); print('Bergkante Korrelation min', round(lo, 3), 'letzter Versatz', T[-1][:2, 2].round(1))
# Fluchtpunkt der Straße: Umgebung verfolgen, dann an drei abgelesenen Stellen festhalten
key = {92: None, 110: (250, 888), 145: (170, 885), 180: (220, 886)}; V = {110: np.array([250., 888.])}
def move(i, d, v):
    a, b = g('auto', i), g('auto', i + d); x, y = np.round(v).astype(int); x0, y0 = max(0, x - 110), y - 150; t = a[y0:y0 + 230, x0:x0 + 260]; sx = max(0, x0 - 24)
    r = cv2.matchTemplate(b[y0 - 24:y0 + 254, sx:x0 + 284], t, cv2.TM_CCOEFF_NORMED); _, _, _, l = cv2.minMaxLoc(r); return v + (sx + l[0] - x0, l[1] - 24)
for i in range(110, 185): V[i + 1] = move(i, 1, V[i])
for i in range(110, 85, -1): V[i - 1] = move(i, -1, V[i])
print('Fluchtpunkt', {k: V[k].tolist() for k in (86, 110, 145, 180)})
fr = np.arange(85, 186); vp = np.array([V[i] for i in fr]); ks = [110, 145, 180]; e = np.array([np.array(key[k]) - V[k] for k in ks])
vp += np.stack([np.interp(fr, ks, e[:, j]) for j in (0, 1)], 1); vp = np.stack([cv2.GaussianBlur(vp[:, j:j + 1], (1, 7), 1.2)[:, 0] for j in (0, 1)], 1); out['vp'] = np.vstack([np.zeros((85, 2)), vp])
np.savez('work/track.npz', **out)
