#!/usr/bin/env python3
"""Mischt out/ton.wav: Musik Takt 12 bis 19, dann Sprung in den echten Schluss (Takt 36 ff.), Wischer und leise Aufschläge."""
import os, subprocess, json, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
os.chdir(os.path.dirname(os.path.abspath(__file__)))
SR, T, BAR = 48000, 26.4, 2.4; n = int(SR * T); at = lambda f: f / 30
def load(p, s=0, d=None):
    c = ['ffmpeg', '-v', 'error', '-ss', str(s)] + (['-t', str(d)] if d else []) + ['-i', p, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-']
    return np.frombuffer(subprocess.run(c, capture_output=True, check=True).stdout, 'f4').reshape(-1, 2).astype('f8')
OFF = float(os.environ.get('OFF', -.01)); x = load('audio/silver-lining.mp3'); s = lambda t: int(round((t + OFF) * SR)); m = int(.02 * SR)
a, b = x[s(12 * BAR):s(20 * BAR) + m].copy(), x[s(36 * BAR):].copy(); u = np.linspace(0, 1, m)[:, None]
mus = np.zeros((n + SR * 9, 2)); k = len(a) - m; a[-m:] *= np.cos(u * np.pi / 2); b = np.vstack([x[s(36 * BAR) - 0:s(36 * BAR) + m] * np.sin(u * np.pi / 2), b[m:]]); mus[:len(a)] += a; mus[k:k + len(b)] += b[:len(mus) - k]; mus = mus[:n]
t = np.arange(n) / SR; mus *= (np.clip(t / .008, 0, 1) * np.clip((T - .03 - t) / 1.1, 0, 1))[:, None]
fx = np.zeros((n, 2)); g = np.random.default_rng(5); nrm = lambda v: v / np.abs(v).max()
def put(v, sec, gain): i = int(sec * SR); v = v[max(0, -i):]; i = max(0, i); v = v[:n - i]; fx[i:i + len(v)] += v * gain
def whoosh(f, d, gain, lo=300, hi=3500, pan=1, peak=.6):
    q = int(d * SR); u = np.linspace(0, 1, q); v = sosfilt(butter(2, (lo, hi), 'band', fs=SR, output='sos'), g.normal(0, 1, (q, 2)), axis=0); e = np.where(u < peak, (u / peak) ** 2.5, ((1 - u) / (1 - peak)) ** 1.6); p = u if pan > 0 else 1 - u
    put(nrm(v * e[:, None] * np.stack([1 - .7 * p, .3 + .7 * p], 1)), at(f) - peak * d, gain)
im = nrm(load('audio/impact.wav')); im = im[int(np.argmax(np.abs(im).max(1) > .3)):]
for f, q in ((0, .22), (288, .42), (432, .3), (504, .25), (648, .3)): put(im, at(f), q)
whoosh(108, .9, .24, peak=.8); whoosh(180, .5, .12)
for i, f in enumerate((302, 320, 338, 356)): whoosh(f, .55, .17, 250, 2600, 1 if i % 2 else -1)       # Buchstaben ziehen vorbei
for f in (378, 396, 414): whoosh(f + 3, .3, .1, 800, 6000)
whoosh(462, 1., .1, 200, 1500, peak=.5); whoosh(516, 1.7, .15, 500, 7000, peak=.35); whoosh(588, .9, .09, 250, 2200); whoosh(690, 3., .07, 400, 5000, peak=.4)
mus *= .11 / np.sqrt((mus ** 2).mean()); mix = np.tanh((mus + fx * .5) * 1.05); wavfile.write('work/mix.wav', SR, mix.astype('f4'))
r = subprocess.run(['ffmpeg', '-hide_banner', '-i', 'work/mix.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
j = json.JSONDecoder().raw_decode(r[r.rindex('{'):])[0]; print('vorher', j['input_i'], 'LUFS')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', 'work/mix.wav', '-af', f"volume={-14 - float(j['input_i']):.2f}dB,alimiter=limit=0.8:level=0:attack=3:release=60", '-ar', '48000', '-c:a', 'pcm_s24le', 'out/ton.wav'], check=True)
