#!/usr/bin/env python3
"""Stellt surf.png und bike.png aus den Quellclips frei.  freisteller.py <Clip-Ordner> <isnet-general-use.onnx>
Modell: https://github.com/danielgatis/rembg/releases/download/v0.0.0/isnet-general-use.onnx  (braucht onnxruntime)"""
import os, sys, cv2, numpy as np, onnxruntime as ort
clips, model = sys.argv[1:3]; out = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'assets')
S = ort.InferenceSession(model); INP = S.get_inputs()[0].name
def cut(p, t, x, y, w, h):
    v = cv2.VideoCapture(f'{clips}/{p}.mp4'); v.set(cv2.CAP_PROP_POS_MSEC, t * 1000); im = v.read()[1][y:y + h, x:x + w]
    k = 1024 / max(w, h); r = cv2.resize(im, (round(w * k), round(h * k))); a = np.zeros((1024, 1024, 3), np.uint8); a[:r.shape[0], :r.shape[1]] = r
    m = S.run(None, {INP: (a[..., ::-1] / 255. - .5).astype('f4').transpose(2, 0, 1)[None]})[0][0, 0]
    m = (m - m.min()) / (m.max() - m.min()); m = cv2.resize(m[:r.shape[0], :r.shape[1]], (w, h)); return np.dstack([im, (m * 255).astype('u1')])
def poly(shape, *ps):
    b = np.zeros(shape, 'u1')
    for p in ps: cv2.fillPoly(b, [np.array(p, np.int32)], 255, cv2.LINE_AA)
    return b
# Biker: nur die größte Fläche behalten, Lenker und Kennschild von Hand
c = cut('mtb/two-mountain-bikers-jumping-off-ramps', 2.42, 700, 0, 640, 900)
_, l, st, _ = cv2.connectedComponentsWithStats((c[..., 3] > 110).astype('u1')); g = cv2.dilate((l == 1 + st[1:, 4].argmax()).astype('u1'), np.ones((5, 5)))
b = poly(c.shape[:2], [(438, 345), (490, 333), (540, 322), (577, 308), (578, 324), (545, 333), (524, 338), (519, 352), (508, 351), (499, 340), (446, 351)], [(398, 428), (409, 432), (398, 477), (384, 471)])
c[..., 3] = np.maximum(c[..., 3] * g, cv2.GaussianBlur(b, (3, 3), 0)); cv2.imwrite(f'{out}/bike.png', c)
# Surfer: das Modell übersieht das Brett
c = cut('surf/aerial-view-of-people-surfing', 10.0, 560, 660, 420, 380); f = 480 / 380
p = [(1478, 664), (1482, 690), (1466, 742), (1434, 790), (1402, 814), (1392, 806), (1408, 770), (1440, 712), (1462, 676)]
a = np.maximum(c[..., 3], poly(c.shape[:2], [((x - 1070) / f, (y - 480) / f) for x, y in p]))
for q in cv2.findContours((a > 100).astype('u1'), cv2.RETR_CCOMP, 2)[0]:
    if cv2.contourArea(q) < 400: cv2.drawContours(a, [q], -1, 255, -1)
c[..., 3] = a; cv2.imwrite(f'{out}/surf.png', c)
