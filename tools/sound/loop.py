"""Finds the best loop in a piece that Demucs has split, and writes its layers so that they repeat without a seam.

  python tools/sound/loop.py stems-folder/ out/ [--least 24] [--look]

The folder holds drums, bass, other and vocals.wav. `rest` is the last two together: an erhu is often taken for a voice.
The loop starts on a beat, is a whole number of bars, and everything plays all through it. Each file is the loop with
PAD seconds of itself before and after, so a player that loops PAD to PAD + length never hears what the
encoder adds at the ends. Prints the length, speed and how alike the two ends are (1 is the same). --look writes nothing.
"""
import argparse
import json
from pathlib import Path

import numpy as np
import soundfile
from scipy.signal import stft

PAD, FADE = 0.25, 0.12

args = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
args.add_argument('stems', type=Path)
args.add_argument('out', type=Path)
args.add_argument('--least', type=float, default=24)
args.add_argument('--look', action='store_true')
args = args.parse_args()

stems = {name: soundfile.read(args.stems / f'{name}.wav', dtype='float32') for name in ('drums', 'bass', 'other', 'vocals')}
rate = stems['drums'][1]
layers = {'drums': stems['drums'][0], 'bass': stems['bass'][0], 'rest': stems['other'][0] + stems['vocals'][0]}
mix = sum(layers.values())
HOP = 512
hz = rate / HOP


def spectrum(x):
    _, _, z = stft(x.mean(1), rate, nperseg=2048, noverlap=2048 - HOP)
    return np.log1p(100 * np.abs(z))


def bands(s, n=48):
    edges = np.unique(np.geomspace(2, s.shape[0] - 1, n + 1).astype(int))
    return np.stack([s[a:b].mean(0) for a, b in zip(edges[:-1], edges[1:])])


full = bands(spectrum(mix))
flux = np.maximum(0, np.diff(bands(spectrum(layers['drums'] + layers['bass'] * 0.5)), axis=1)).sum(0)
flux = np.maximum(0, np.diff(full, axis=1)).sum(0) + 2 * flux
flux = (flux - flux.mean()) / flux.std()

# the speed: how well the hits agree with themselves one, two and four beats on
best, beat = -9, 0
for bpm in np.arange(70, 170, 0.25):
    gap = 60 / bpm * hz
    score = sum(np.mean(flux[:len(flux) - int(round(gap * k))] * flux[int(round(gap * k)):]) for k in (1, 2, 4, 8)) / 4
    if score > best:
        best, beat = score, gap

level = {name: np.array([np.sqrt(np.mean(x[int(i * HOP):int(i * HOP) + rate] ** 2)) for i in range(0, full.shape[1] - int(hz), 4)]) for name, x in layers.items()}
heard = {name: 20 * np.log10(v + 1e-6) for name, v in level.items()}
if args.look:
    for name, v in heard.items():
        print(name.ljust(6), ' '.join(f'{x:.0f}' for x in v[::int(hz / 4)]))

unit = full - full.mean(1, keepdims=True)
span = int(2 * hz)
found = []
bar = beat * 4
for bars in range(4, 200):
    long = int(round(bar * bars))
    if long / hz < args.least or long + span >= unit.shape[1]:
        continue
    for start in range(int(0.3 * hz), unit.shape[1] - long - span, 2):
        a, b = unit[:, start:start + span], unit[:, start + long:start + long + span]
        alike = float((a * b).sum() / np.sqrt((a * a).sum() * (b * b).sum()))
        there = min(float(np.mean(v[start // 4:(start + long) // 4] > -45)) for v in heard.values())
        found.append((alike * 0.7 + there * 0.6 + min(long / hz, 48) / 400 + flux[start] * 0.01, start, long, bars, alike, there))
if not found:
    raise SystemExit(f'{args.stems}: too short for a loop of {args.least} s')
_, start, long, bars, alike, there = max(found)

# to the sample: slide the far end until the two ends line up best
a0, n, reach = start * HOP, rate, int(0.03 * rate)
near = mix[a0:a0 + n].mean(1)
far = mix[a0 + long * HOP - reach:a0 + long * HOP + n + reach].mean(1)
line = np.correlate(far, near, 'valid') / np.sqrt(np.convolve(far ** 2, np.ones(n), 'valid') * (near ** 2).sum() + 1e-9)
size = long * HOP - reach + int(line.argmax())
fact = {'secs': round(size / rate, 4), 'bpm': round(float(60 * hz / beat), 2), 'bars': bars, 'from': round(a0 / rate, 2), 'alike': round(alike, 2), 'all': round(float(there), 2), 'beat': round(float(best), 2), 'pad': PAD}
print(json.dumps(fact))
if not args.look:
    args.out.mkdir(parents=True, exist_ok=True)
    fade = int(FADE * rate)
    up = np.sin(np.linspace(0, np.pi / 2, fade))[:, None]
    # (whole.wav is all of it together, for measuring)
    for name, x in [*layers.items(), ('whole', mix)]:
        one = x[a0:a0 + size].copy()
        one[:fade] = one[:fade] * up + x[a0 + size:a0 + size + fade] * up[::-1]
        pad = int(PAD * rate)
        soundfile.write(args.out / f'{name}.wav', np.concatenate([one[-pad:], one, one[:pad]]), rate, subtype='PCM_24')
    (args.out / 'loop.json').write_text(json.dumps(fact))
