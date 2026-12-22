"""Makes a street that goes on for ever, in stereo, out of two takes of the same place.

  python tools/sound/bed.py left.wav right.wav out/ [--skip 0.5]

Each take leans to one side. The end melts into the beginning over three seconds, at the same power, so nobody hears it turn.
Writes out/bed.wav (padded like loop.py's layers), whole.wav and loop.json for pack.mjs.
"""
import argparse
import json
from pathlib import Path

import numpy as np
import soundfile

PAD, MELT = 0.25, 3.0
args = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
args.add_argument('left', type=Path)
args.add_argument('right', type=Path)
args.add_argument('out', type=Path)
args.add_argument('--skip', type=float, default=0.5)
args = args.parse_args()

(a, rate), (b, _) = (soundfile.read(p, dtype='float32') for p in (args.left, args.right))
skip = int(args.skip * rate)
n = min(len(a), len(b)) - skip
a, b = a[skip:skip + n], b[skip:skip + n]
# as loud as each other
b = b * np.sqrt(np.mean(a ** 2) / np.mean(b ** 2))
x = np.stack([a + 0.45 * b, b + 0.45 * a], 1)
melt = int(MELT * rate)
size = n - melt
up = np.sin(np.linspace(0, np.pi / 2, melt))[:, None]
one = x[:size].copy()
one[:melt] = one[:melt] * up + x[size:] * up[::-1]
pad = int(PAD * rate)
whole = np.concatenate([one[-pad:], one, one[:pad]])
args.out.mkdir(parents=True, exist_ok=True)
for name in ('bed', 'whole'):
    soundfile.write(args.out / f'{name}.wav', whole / max(1, np.abs(whole).max()), rate, subtype='PCM_24')
(args.out / 'loop.json').write_text(json.dumps({'secs': round(size / rate, 4), 'pad': PAD}))
print(args.out.name, round(size / rate, 2), 's')
