"""Bake a continuous three-strand rope into the shared surface atlas.

uv run --no-project --with pillow --with numpy python tools/look/scans/hemp.py PATH_TO_BASISU
The optional second argument is the output directory. Like pack.py, use the
ETC1S encoder from Basis Universal. No photographic inputs or runtime noise.
"""
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image

N = 1024
tau = 2 * np.pi


def surface():
    rng = np.random.default_rng(37862)
    v, u = np.mgrid[:N, :N] / N  # u along the rope, v around it

    def noise(a, b, cols, rows):
        grid = rng.uniform(-1, 1, (rows, cols))
        x, y = a * cols, b * rows
        i, j = np.floor(x).astype(int), np.floor(y).astype(int)
        p, q = x-i, y-j
        p, q = p*p*(3-2*p), q*q*(3-2*q)
        def row(k):
            return grid[k % rows, i % cols]*(1-p) + grid[k % rows, (i+1) % cols]*p
        return row(j)*(1-q) + row(j+1)*q

    # All pitches are integral across a tile. The fine yarns turn back against
    # the lay of the three strands. A slow wander breaks up the regular pitch.
    lay = 3*v + 2*u + .027*noise(u,v,5,5) + .01*noise(u,v,9,14)
    turn = v - .52*u + .011*np.sin(tau*lay) + .0036*noise(u,v,11,14)
    yarn = 25*turn + .054*noise(u,turn,33,50)
    grain = 150*turn + .25*np.sin(tau*yarn) + .22*noise(u,turn,31,75)

    def strand(phase):
        return np.sqrt(np.maximum(0, 1 - (2*(phase % 1)-1)**2))
    main, bundle, hair = strand(lay), strand(yarn), strand(grain)
    fleck = noise(u,turn,45,250)
    fade = noise(u,turn,13,25)
    yarn_tone = noise(u,turn,5,125)
    loose = np.zeros_like(u)
    # A few flyaway fibres, swept in short arcs across neighbouring yarns.
    count = 1550
    t = np.linspace(0, 1, 99)
    def vary(a, b):
        return rng.uniform(a, b, (count, 1))
    span = vary(8, 71)
    x = vary(0, N) + span*t
    y = vary(0, N) + span*(vary(-.63,1.1)*t + vary(-.18,.18)*np.sin(tau*t))
    for i in [0,1]:
        for j in [0,1]:
            support = (1-abs(x%1 - i))*(1-abs(y%1 - j))
            np.maximum.at(loose, ((np.floor(y).astype(int)+j)%N, (np.floor(x).astype(int)+i)%N),
                          support * np.sin(np.pi*t)**.55)

    # Heights in repeat units. Carry occlusion in alpha separately from
    # sun-independent fibre colour and the polishing of exposed crowns.
    height = .027*main + .0031*bundle + .00058*hair + .00027*fleck + .0013*loose
    def slope(axis):
        return (np.roll(height, 1, axis) - np.roll(height, -1, axis))*(.5*N)
    nx, ny = slope(1), -slope(0)
    scale = .5/np.sqrt(1+nx*nx+ny*ny)
    shade = .19 + .62*main + .14*bundle + .05*hair
    rough = .93 - .17*hair*main - .04*bundle + .05*yarn_tone
    value = (.48 + .31*main + .16*bundle + .08*hair + .11*fade +
             .21*yarn_tone + .14*fleck + .7*loose)
    hue = .05*fade + .04*fleck
    colour = np.stack([.49*value, (.335+hue)*value, (.186+hue)*value], axis=-1)
    colour = np.clip(colour + loose[:,:,None]*.26, 0, 1)
    print('mean', colour.mean((0,1)).round(4), 'roughness', round(float(rough.mean()),3))
    return {
        'colour': np.dstack([colour**(1/2.2), height/.032]),
        'relief': np.dstack([.5+nx*scale, .5+ny*scale, rough, shade]),
    }


if __name__ == '__main__':
    encoder, *where = sys.argv[1:]
    out = Path(where[0]) if where else Path(__file__).parents[3] / 'src/look/scans/files'
    out.mkdir(exist_ok=True, parents=True)
    with tempfile.TemporaryDirectory() as tmp:
        for kind, values in surface().items():
            raw = Path(tmp) / (kind+'.png')
            Image.fromarray(np.rint(values.clip(0,1)*255).astype(np.uint8)).save(raw)
            to = out / ('rope-hemp.' + kind + '.ktx2')
            flags = ['-linear', '-quality', '95'] if kind == 'relief' else ['-quality', '80']
            subprocess.run([encoder, '-ktx2', '-etc1s', '-mipmap', '-effort', '4',
                            '-max_threads', '3', *flags, str(raw), '-output_file', str(to)],
                           check=True, stdout=subprocess.DEVNULL)
            print(to.name, to.stat().st_size)
