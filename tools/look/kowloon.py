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


def tile(folder, x, digest):
    path = folder / ('N22E%d.hgt.gz' % x)
    data = path.read_bytes()
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError(f'check the edition of {path}')
    return np.frombuffer(gzip.decompress(data), '>i2').reshape(3601, 3601)


def survey(folder):
    west = tile(folder, 113, '9d3301dd0ed572aa8fa9c8a3ac36e4f9dd37923112b2838eb4937dadcf726536')
    east = tile(folder, 114, '18fb0d6bbe88c5032b36b197e9db9b3e933936b818fb666ec551b9be7e1c010e')
    # First and last longitude samples of neighbouring tiles coincide.
    ground = np.concatenate((west[:, :-1], east), axis=1).astype(float)
    ground[ground < 0] = 0
    theta = np.arange(N) * 2*np.pi/N
    column = np.sin(theta) / 28.61
    row = -np.cos(theta) / 30.761

    def height(d):
        y = (23-LAT)*3600 + row*d
        x = (LON-113)*3600 + column*d
        i, j = y.astype(int), x.astype(int)
        if i.min() < 0 or j.min() < 0 or i.max() >= 3600 or j.max() >= 7200:
            raise ValueError('outside of survey')
        u, v = x-j, y-i
        a = ground[i, j]*(1-u) + ground[i, j+1]*u
        b = ground[i+1, j]*(1-u) + ground[i+1, j+1]*u
        return a*(1-v) + b*v

    # Projected error matters most on the nearest ridge. Each annulus
    # spans the same fractional distance and carries the height of
    # crests that might otherwise fall between its sample points.
    rows, metres = [], []
    radial = np.geomspace(1170, 34700, RINGS+1)
    for i, r in enumerate(radial):
        half = r*((radial[1]/radial[0])**.5-1)
        samples = height(np.linspace(r-half, r+half, 1+int(np.ceil(half/14)))[:, None])
        h = .72*samples.max(axis=0) + .28*samples.mean(axis=0)
        metres.append(round(r))
        rows.append(np.rint(h/HEIGHT).clip(0,255).astype(np.uint8))
    return dict(width=N, metres=metres, quantum=HEIGHT,
                relief=base64.b64encode(np.array(rows).tobytes()).decode())


if __name__ == '__main__':
    content = survey(Path(sys.argv[1]))
    out = HERE / 'profiles.json'
    out.write_text(json.dumps(content, separators=(',', ':'))+'\n')
    print(out.name, out.stat().st_size)
