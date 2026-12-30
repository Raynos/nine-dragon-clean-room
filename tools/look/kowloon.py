"""Sample the high ground around the former Walled City, in metres.

uv run --no-project --with numpy python tools/look/kowloon.py /path/to/tiles
See src/look/light/kowloon/SOURCE.txt for the tiles and credits.
"""
import base64
import gzip
import hashlib
import json
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).parents[2] / 'src/look/light/kowloon'
N = 1536
RINGS = 64
HEIGHT = 4
LON, LAT = 114.19000, 22.33194


def tile(folder, y, x, digest):
    path = folder / ('N%dE%d.hgt.gz' % (y, x))
    data = path.read_bytes()
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError(f'check the edition of {path}')
    return np.frombuffer(gzip.decompress(data), '>i2').reshape(3601, 3601)


def survey(folder):
    west = tile(folder, 22, 113, '9d3301dd0ed572aa8fa9c8a3ac36e4f9dd37923112b2838eb4937dadcf726536')
    east = tile(folder, 22, 114, '18fb0d6bbe88c5032b36b197e9db9b3e933936b818fb666ec551b9be7e1c010e')
    sw = tile(folder, 21, 113, 'd45ce6d67bb6f6ed7a04f26d2730cf3b57262e33cf70d245ab17aed35635b837')
    se = tile(folder, 21, 114, '974f1afc064a6838a06f7ca86d588f3d821a5c4f8d3331ae54c50208875c3764')
    # First and last longitude samples of neighbouring tiles coincide.
    ground = np.block([[west[:-1, :-1], east[:-1]], [sw[:, :-1], se]])
    ground[ground < 0] = 0
    theta = np.arange(N) * 2*np.pi/N
    column = np.sin(theta) / 28.61
    row = -np.cos(theta) / 30.761

    def height(d):
        y = (23-LAT)*3600 + row*d
        x = (LON-113)*3600 + column*d
        i, j = y.astype(int), x.astype(int)
        if i.min() < 0 or j.min() < 0 or i.max() >= 7200 or j.max() >= 7200:
            raise ValueError('outside of survey')
        u, v = x-j, y-i
        a = ground[i, j]*(1-u) + ground[i, j+1]*u
        b = ground[i+1, j]*(1-u) + ground[i+1, j+1]*u
        return a*(1-v) + b*v

    # Projected error matters most on the nearest ridge. Each annulus
    # spans the same fractional distance and carries the height of
    # crests that might otherwise fall between its sample points.
    rows, metres = [], []
    # Reserve the last ten bands for the distant mainland. The angular
    # resolution is the same but the eye only needs the highest spurs.
    radial = np.r_[np.geomspace(1170, 26000, RINGS-9), np.geomspace(26000, 70900, 11)[1:]]
    edges = np.r_[1140, np.sqrt(radial[:-1]*radial[1:]), 73000]
    for i, r in enumerate(radial):
        lo, hi = edges[i:i+2]
        samples = height(np.linspace(lo, hi, 1+int(np.ceil((hi-lo)/28)))[:, None])
        k = .72 + .21*max(0, (i-RINGS+10)/10)
        h = k*samples.max(axis=0) + (1-k)*samples.mean(axis=0)
        # A 250 m spur from the last band lies nearly edge on after
        # projection to the game's shore. Average the steepest folds
        # across the bearing. Preserve an irregular rock silhouette.
        if i > RINGS-15:
            radius = (i-(RINGS-15))/15*6
            offset = np.arange(-int(2*radius), int(2*radius)+1)
            kernel = np.exp(-.5*(offset/radius)**2)
            shade = sum(w*np.roll(h, j) for w, j in zip(kernel, offset))/kernel.sum()
            h = .31*h + .69*shade
        metres.append(round(r))
        rows.append(np.rint(h/HEIGHT).clip(0,255).astype(np.uint8))
    return dict(width=N, metres=metres, quantum=HEIGHT,
                relief=base64.b64encode(np.array(rows).tobytes()).decode())


if __name__ == '__main__':
    content = survey(Path(sys.argv[1]))
    out = HERE / 'profiles.json'
    out.write_text(json.dumps(content, separators=(',', ':'))+'\n')
    print(out.name, out.stat().st_size)
