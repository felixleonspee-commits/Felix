#!/usr/bin/env python3
"""Mischt out/ton.wav: Musik ab Takt 20 (Melodie setzt auf dem Berg ein), Kamera, Aufprall, Projektor, erzeugtes Rauschen."""
import os, subprocess, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
os.chdir(os.path.dirname(os.path.abspath(__file__)))
SR, T = 48000, 25.0; n = int(SR * T); beat = 60 / 115; at = lambda b: round(b * beat * 30) / 30
def load(p, s=0, d=None):
    c = ['ffmpeg', '-v', 'error', '-ss', str(s)] + (['-t', str(d)] if d else []) + ['-i', p, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-']
    return np.frombuffer(subprocess.run(c, capture_output=True, check=True).stdout, 'f4').reshape(-1, 2).astype('f8')
def attack(x):
    e = np.abs(x).max(1); return int(np.argmax(e > .3 * e.max()))
mus = load('../welle-wald/audio/south-waves.mp3', 2.075 + 20 * 4 * beat, T)[:n].copy()
mus = np.pad(mus, ((0, n - len(mus)), (0, 0))); t = np.arange(n) / SR
low = sosfilt(butter(2, 700, 'low', fs=SR, output='sos'), mus, axis=0)
k = np.clip((t - at(44)) / .5, 0, 1)[:, None]; mus = mus * (1 - k) + low * k * 1.1        # Schlussbild: dumpfer, wie aus der Ferne
mus *= (np.clip(t / .01, 0, 1) * np.clip((T - .05 - t) / 1.4, 0, 1) ** 1.3)[:, None]
fx = np.zeros((n, 2))
def put(x, s, g, align=True):
    a = int(s * SR) - (attack(x) if align else 0); x = x[max(0, -a):]; a = max(0, a); x = x[:n - a]; fx[a:a + len(x)] += x * g
nrm = lambda x: x / np.abs(x).max()
sh, im = nrm(load('../welle-wald/audio/shutter.wav')), nrm(load('../welle-wald/audio/impact.wav'))
for b in (10, 30): put(sh, at(b), .5)
for b, g in ((0, .3), (12, .28), (20, .5), (24, .38), (28, .32), (32, .45), (36, .3)): put(im, at(b), g)
pr = load('../welle-wald/audio/projector.mp3', 3, 4); pr = pr / np.sqrt((pr ** 2).mean())
def fade(x, i, o): m = len(x) / SR; u = np.arange(len(x)) / SR; return x * (np.clip(u / i, 0, 1) * np.clip((m - u) / o, 0, 1))[:, None]
put(fade(pr[:int(at(4) * SR)], .03, .15), 0, .018, False); put(fade(pr[:int((T - at(44)) * SR)], .1, .5), at(44), .022, False)
g = np.random.default_rng(3)
def whoosh(s, d, gain, lo=300, hi=3500, pan=1):
    m = int(d * SR); u = np.linspace(0, 1, m); x = g.normal(0, 1, (m, 2)); x = sosfilt(butter(2, (lo, hi), 'band', fs=SR, output='sos'), x, axis=0)
    e = np.where(u < .6, (u / .6) ** 2.5, ((1 - u) / .4) ** 1.6); p = u if pan > 0 else 1 - u
    put(nrm(x * (e[:, None] * np.stack([1 - .7 * p, .3 + .7 * p], 1))), s - .6 * d, gain, False)
for i, (b, d, v) in enumerate(((8, .7, .16), (12, .45, .22), (16, 1.1, .14), (20, .6, .2), (22, .35, .1), (26, .35, .1), (32, .45, .22), (36, .9, .16), (40, 1.2, .1))): whoosh(at(b), d, v, pan=1 if i % 2 else -1)
whoosh(at(2.6), 1.6, .12, 700, 7000)                                                     # Gischt am ersten Turn
mus *= 1 / np.sqrt((mus ** 2).mean()) * .11
wavfile.write('work/fx.wav', SR, fx.astype('f4')); mix = np.tanh((mus + fx * .55) * 1.05); wavfile.write('work/mix.wav', SR, mix.astype('f4'))
import json, re
r = subprocess.run(['ffmpeg', '-hide_banner', '-i', 'work/mix.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
j = json.JSONDecoder().raw_decode(r[r.rindex('{'):])[0]; print(j['input_i'], j['input_tp'])
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', 'work/mix.wav', '-af', f"volume={-14 - float(j['input_i']):.2f}dB,alimiter=limit=0.8:level=0:attack=3:release=60", '-ar', '48000', '-c:a', 'pcm_s24le', 'out/ton.wav'], check=True)
