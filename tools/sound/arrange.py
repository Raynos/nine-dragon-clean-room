"""Builds a loop from the strong bars of a piece that Demucs has split, when no stretch of it is strong for long enough.

  python tools/sound/arrange.py stems-folder/ out/ --bar 2.336 --at 20.0,22.33,24.66,38.57,40.91 --order 0,1,2,0,3,4,3,4,0,1,2,4

--at: where bars begin (s), each on its first stroke. --order: which of them, one after another. Cuts are made a moment
before the stroke, with a short crossfade. The drums get a low drum of our own on the same beat (made here from a falling
tone and a little noise, no recording), since a split-off drum layer is mostly thin. Writes what loop.py writes.
"""
import argparse
import json
from pathlib import Path

import numpy as np
import soundfile

PAD, FADE, EARLY = 0.25, 0.03, 0.02

args = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
args.add_argument('stems', type=Path)
args.add_argument('out', type=Path)
args.add_argument('--bar', type=float, required=True)
args.add_argument('--at', required=True)
args.add_argument('--order', required=True)
args.add_argument('--drums', type=float, default=4, help='dB on the drums that were there')
args.add_argument('--bass', type=float, default=2, help='dB on the bass')
args.add_argument('--own', type=float, default=-9, help='dB of our own drum at its strongest')
args = args.parse_args()

stems = {n: soundfile.read(args.stems / f'{n}.wav', dtype='float32') for n in ('drums', 'bass', 'other', 'vocals')}
rate = stems['drums'][1]
gain = lambda db: 10 ** (db / 20)
layers = {'drums': stems['drums'][0] * gain(args.drums), 'bass': stems['bass'][0] * gain(args.bass), 'rest': stems['other'][0] + stems['vocals'][0]}
at, order = [float(x) for x in args.at.split(',')], [int(x) for x in args.order.split(',')]
bar, fade, early = round(args.bar * rate), round(FADE * rate), round(EARLY * rate)
whole = bar * len(order)


def arranged(x):
    """every bar laid down round a circle, each a little longer than itself, so that the end runs into the start as well"""
    out = np.zeros((whole, x.shape[1]), np.float32)
    ramp = np.sin(np.linspace(0, np.pi / 2, fade))[:, None] ** 2
    for i, k in enumerate(order):
        start = round(at[k] * rate) - early
        piece = x[start:start + bar + fade].copy()
        piece[:fade] *= ramp
        piece[-fade:] *= ramp[::-1]
        where = (np.arange(len(piece)) + i * bar - early) % whole
        np.add.at(out, where, piece)
    return out


def drum(low, long, loud, r):
    t = np.arange(round(rate * long * 3)) / rate
    tone = np.sin(2 * np.pi * (low * t + low * 0.9 * 0.035 * (1 - np.exp(-t / 0.035)))) * np.exp(-t / long)
    skin = np.convolve(r.standard_normal(len(t)), np.ones(9) / 9, 'same') * np.exp(-t / 0.018) * 0.7
    return ((tone + skin) * np.minimum(1, t / 0.002) * loud).astype(np.float32)


def own():
    """long, short, short, long: the same figure in every bar, a run of small strokes into every fourth"""
    r, out, step = np.random.default_rng(9), np.zeros((whole, 2), np.float32), bar / 16
    for b in range(len(order)):
        hits = [(0, 1, 52), (3, 0.42, 74), (6, 0.7, 60), (8, 0.8, 55), (11, 0.4, 74), (12, 0.6, 66), (14, 0.5, 74)]
        if b % 4 == 3:
            hits = hits[:4] + [(s, 0.32 + 0.09 * (s - 9), 78) for s in range(9, 16)]
        for s, loud, low in hits:
            x, side = drum(low * r.uniform(0.98, 1.02), 0.2 if low < 60 else 0.12, loud * r.uniform(0.88, 1.05) * gain(args.own), r), r.uniform(-0.25, 0.25)
            where = (np.arange(len(x)) + round(b * bar + s * step + r.normal(0, 0.003) * rate)) % whole
            np.add.at(out, where, x[:, None] * np.array([1 - side, 1 + side], np.float32))
    return out


args.out.mkdir(parents=True, exist_ok=True)
pad = round(PAD * rate)
done = {n: arranged(x) for n, x in layers.items()}
done['drums'] = done['drums'] + own()
for n, x in {**done, 'whole': sum(done.values())}.items():
    soundfile.write(args.out / f'{n}.wav', np.concatenate([x[-pad:], x, x[:pad]]), rate, subtype='FLOAT')
fact = {'secs': round(whole / rate, 4), 'bpm': round(240 / args.bar, 2), 'bars': len(order), 'pad': PAD}
(args.out / 'loop.json').write_text(json.dumps(fact))
print(json.dumps(fact))
