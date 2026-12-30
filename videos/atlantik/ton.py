#!/usr/bin/env python3
"""Mischt out/ton.wav: vier Takte ohne Bass (88 bis 91), beim Untertauchen dumpf, dann mit vollem Bass (80 bis 86) und ruhiger Ausklang (Takt 88)."""
import os, subprocess, json, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
os.chdir(os.path.dirname(os.path.abspath(__file__)))
SR, T, BT = 48000, 25.0, 60 / 115; n = int(SR * T); BAR = 4 * BT
def load(p): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, 'f4').reshape(-1, 2).astype('f8')
x = load('audio/before-the-dawn.mp3'); at = lambda k: int(round((.018 + k * BAR) * SR)); m = int(.012 * SR); mus = np.zeros((n + SR, 2)); u = np.linspace(0, 1, m)[:, None]
for pos, a, b in ((0, 88, 92), (4, 80, 87), (11, 88, 89)):
    s = x[at(a) - m:at(b)].copy(); s[:m] *= np.sin(u * np.pi / 2); s[-m:] *= np.cos(u * np.pi / 2); p = int(round(pos * BAR * SR)) - m
    if p < 0: s, p = s[-p:], 0
    s = s[:len(mus) - p]; mus[p:p + len(s)] += s
mus = mus[:n]; t = np.arange(n) / SR; q = t / BT
low = sosfilt(butter(4, 420, 'low', fs=SR, output='sos'), mus, axis=0); k = (np.clip((q - 13.6) / .5, 0, 1) * (q < 16))[:, None]; mus = mus * (1 - k) + low * 1.25 * k
mus *= (np.where(q < 16, 1.12, 1.) * np.clip(t / .01, 0, 1) * np.clip((T - .05 - t) / 1.9, 0, 1) ** 1.2)[:, None]
fx = np.zeros((n, 2)); g = np.random.default_rng(7); nrm = lambda v: v / np.abs(v).max()
def put(v, sec, gain): i = int(sec * SR); v = v[max(0, -i):]; i = max(0, i); v = v[:n - i]; fx[i:i + len(v)] += v * gain
def noise(sec, d, gain, lo, hi, peak=.6, pan=0):
    z = int(d * SR); u = np.linspace(0, 1, z); v = sosfilt(butter(2, (lo, hi), 'band', fs=SR, output='sos'), g.normal(0, 1, (z, 2)), axis=0); e = np.where(u < peak, (u / peak) ** 2, ((1 - u) / (1 - peak)) ** 1.5); v = v * e[:, None]
    if pan: r = u if pan > 0 else 1 - u; v = v * np.stack([1 - .7 * r, .3 + .7 * r], 1)
    put(nrm(v), sec - peak * d, gain)
im = nrm(load('audio/impact.wav')); im = im[int(np.argmax(np.abs(im).max(1) > .3)):]; b = lambda v: round(v * BT * 30) / 30
noise(b(3), 4.6, .1, 200, 4500, .55); noise(b(10.5), 2.6, .1, 300, 5000, .5); noise(b(13.7), 1.4, .26, 150, 2500, .5)      # Brandung, Eintauchen
noise(b(16), 1.5, .2, 400, 7000, .93); put(im, b(16), .5); put(im, b(36), .3)
for i, c in enumerate((20, 24, 28, 32, 33, 34, 35)): noise(b(c), .4, .1, 500, 6000, .7, 1 if i % 2 else -1)
noise(b(41.6), 1.6, .1, 500, 7000, .4)
mus *= .11 / np.sqrt((mus ** 2).mean()); mix = np.tanh((mus + fx * .5) * 1.05); wavfile.write('work/mix.wav', SR, mix.astype('f4'))
r = subprocess.run(['ffmpeg', '-hide_banner', '-i', 'work/mix.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
j = json.JSONDecoder().raw_decode(r[r.rindex('{'):])[0]; print('vorher', j['input_i'], 'LUFS')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', 'work/mix.wav', '-af', f"volume={-14 - float(j['input_i']):.2f}dB,alimiter=limit=0.7:level=0:attack=3:release=60", '-ar', '48000', '-c:a', 'pcm_s24le', 'out/ton.wav'], check=True)
