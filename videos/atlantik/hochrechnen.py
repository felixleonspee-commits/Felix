#!/usr/bin/env python3
"""Rechnet die benutzten Bildausschnitte mit Real-ESRGAN (realesr-general-x4v3) hoch. Bricht man ab, macht der nächste Lauf weiter."""
import os, sys, cv2, numpy as np, onnxruntime as o, time
from schnitt import *
so = o.SessionOptions(); so.intra_op_num_threads = 4; s = o.InferenceSession('work/sr.onnx', so); t0 = time.time(); n = 0
for k, sh in enumerate(SHOTS):
    d = f'work/sr/{k:02d}'; os.makedirs(d, exist_ok=True); x0, y0, x1, y1 = box(sh); need = sorted({i for f in range(B(sh[0]), B(sh[1])) for i in (int(when(sh, f)), int(when(sh, f)) + 1)})
    for i in need:
        p = f'{d}/{i:04d}.jpg'
        if os.path.exists(p): continue
        c = cv2.imread(f'{sh[2]}/{i:04d}.jpg')[y0:y1, x0:x1]; q = s.run(None, {'x': (c[..., ::-1].transpose(2, 0, 1)[None] / 255.).astype('f4')})[0][0]
        q = (np.clip(q, 0, 1).transpose(1, 2, 0)[..., ::-1] * 255).astype('u1'); g = max(sh[5], 2.667) if sh[5] < 4 else 4; sz = (round(c.shape[1] * g), round(c.shape[0] * g))
        q = cv2.resize(q, sz, interpolation=cv2.INTER_AREA); l = cv2.resize(c, sz, interpolation=cv2.INTER_CUBIC); cv2.imwrite(p + '.tmp.jpg', cv2.addWeighted(q, .82, l, .18, 0), [1, 96]); os.rename(p + '.tmp.jpg', p); n += 1
    print(k, len(need), round(time.time() - t0), 's', flush=True)
print('fertig', n)
