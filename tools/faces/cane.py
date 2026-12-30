"""Press split cane into the shape of Ren Tao's rain hat. All lengths in mm.

uv run --no-project --with numpy --with pillow python tools/faces/cane.py PATH_TO_BASISU
RG contains slopes, B the exposed surface, A reflectance (companded).
All four channels are linear data, including the mip chain.
"""
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image


def plait(n=2048):
    rng = np.random.default_rng(12761)
    tau = 2 * np.pi
    delta = 480 / n
    grid = (np.arange(n, dtype=np.float32) + .5 - .5*n) * delta
    x, z = np.meshgrid(grid, grid)
    r = np.hypot(x, z)
    a = np.arctan2(x, z)
    noise = rng.uniform(-1, 1, x.shape).astype(np.float32)

    # The backing is a close diagonal twill. The dark little spaces
    # between strips should still return some light in a raking sun.
    u, v = (x + z*.57)/2.36, (z - x*.57)/2.36
    high = (np.floor(u) + np.floor(v)) % 4 < 2
    nap = np.abs(np.sin(np.pi*np.where(high, u, v)))
    h = .32*nap + .028*noise
    tone = .116 + .212*nap + .042*noise + .021*np.sin(x*.154 + z*.13)
    face = .086 + .056*nap
    stain = np.sin(.09*x+.03*z)*np.cos(.056*z-.1) + .54*np.sin(.226*z-.18*x)

    def lay(mask, top, light, polish):
        mask = mask & (top > h)
        h[mask] = top[mask]
        tone[mask] = light[mask]
        face[mask] = polish[mask]

    # Unroll the cone. A straight strip grazes the inner circle of
    # its course. A crossing with odd index ducks below its neighbour.
    flat = np.hypot(1., 128/232).item()
    length = (r + .58*np.sin(5*a+.037*r) + .42*np.cos(9*a-.043*r))*flat

    def basket(start, stop, count, graze, width):
        along = np.sqrt(np.maximum(length**2 - graze**2, .01))
        shift = np.arctan2(along, graze) * flat
        step = tau/count
        for side in [1, -1]:
            idx, across = (a + side*shift)/step, (a - side*shift)/step
            i = np.floor(idx).astype(np.int32)
            def one():
                return rng.uniform(-1, 1, count).astype(np.float32)[i % count]
            # Width tapers and the grain follows the bend of this strip
            # through the crossings, even where the cone wraps round.
            d = (idx-i.astype(np.float32)-.5)*step*along/flat
            d += .54*one() + .37*np.sin(.067*along + 4*one()) + .18*np.cos(along*.155+3*one())
            half = np.minimum(step*along/flat*.466, width*(1 + .173*one() + .056*np.sin(along*.087+5*one())))
            k = d / np.maximum(half, .25)
            grain = .58*np.cos(d*3.47 + along*.033+4*one()) + .28*np.cos(d*7.31+along*.13) + .14*noise
            cross = side * np.sin(np.pi*across) * (1 - (i % 2).astype(np.float32)*2)
            ridge = np.maximum(0, 1-k*k)**.36
            top = 1.53 + .54*ridge + .82*cross + .14*np.sin(along*.116+3*one()) + grain*.152
            split = np.exp(-((k-.66*one())/.053)**2) * np.clip(np.sin(along*.06+5*one())*3-1, 0, 1)
            top -= .29*split
            colour = .488 + .144*one() + .085*cross + .147*grain + .031*noise + .041*stain
            colour += .126*ridge - .08 + np.where(np.abs(k) > .87, .08, 0) - .234*split
            polish = .62 + .115*one() + .08*ridge + .086*cross + .061*grain
            lay((np.abs(k) < 1) & (length > start) & (length < stop), top, colour, polish)

    basket(55, 152, 22, 52, 3.5)
    basket(148, 274, 46, 139.5, 3.58)
    # The crown is closed with crossed splints and a coil. The pin
    # in its centre goes through all three and the oilcloth below.
    for j in range(3):
        t = j*tau/6 + .23
        d = x*np.cos(t) - z*np.sin(t)
        fibre = np.cos(d*3.6 + .02*r)
        cell = (d + 3.5) % 7 - 3.5
        top = .86 + j*.67 + .21*np.cos(cell*.73) + .041*fibre + .038*noise
        lay((length < 52) & (np.abs(d) < 10.5), top,
            .683 + .036*stain + .119*fibre + .065*noise + cell*.053, .721 + fibre*.11)
    dist = np.abs(((length + .36*np.cos(7*a) + .32*np.cos(3*a)) % 3.25) / 1.625 - 1)
    lay((length > 26) & (length < 65), 3.52 - .69*dist**2 + .045*noise,
        .591 - .392*dist**3 + .046*stain + .068*noise, .79 - .25*dist)
    lay(r < 5, 3.56 - .044*r**2, .372 + .123*np.sin(x*2.2) + .08*noise, .86 + .04*noise)
    # Narrow cane hoops tied to the plait with pairs of fibre stitches.
    for mid, width, ties in [(26, 2.3, 8), (64, 3.2, 14), (150, 3.65, 23), (258, 3., 29)]:
        off = length - mid
        strand = np.sin(off*2.47 + np.sin(11*a))
        pin = (a*ties/tau + .143 + .018*np.sin(a*7) + .015*off) % 1 - .5
        tie = np.maximum(0, 1 - ((np.abs(pin)-.047) * 33)**2)**.5
        y = 3.76 if mid < 120 else 3.29
        lay(np.abs(off) < width + tie*.72, y + .13*strand + .77*tie - .39*(off/width)**4,
            .408 + .102*strand + .346*tie + .06*stain + .047*noise, .67 + .17*tie + .057*strand)

    # Horizon occlusion at the edges of the laths. Keep this distinct
    # from the local slope so that a moving lamp can rake the surface.
    shade = np.zeros_like(x)
    for j in range(8):
        best = np.zeros_like(x)
        for run in [.66, 1.45, 3.4, 6.9]:
            at = tuple(round(f*run/delta) for f in [np.cos(j*tau/8), np.sin(j*tau/8)])
            slope = (np.roll(h, at, axis=(0, 1)) - h) / run
            best = np.maximum(best, slope)
        shade += best/np.sqrt(1 + best*best)/8
    tone *= np.maximum(.31, 1 - 1.39*shade)
    dz, dx = np.gradient(h, delta)
    k = .46 / np.sqrt(.81 + dx*dx + dz*dz)
    return np.stack([.5-dx*k, .5-dz*k, face, tone], -1)


if __name__ == '__main__':
    encoder, *folder = sys.argv[1:]
    out = Path(folder[0]) if folder else Path(__file__).parents[2] / 'src/faces/heads/ren-tao'
    out.mkdir(parents=True, exist_ok=True)
    full = plait()
    with tempfile.TemporaryDirectory() as tmp:
        for suffix, n in [('-half', 512), ('', 1024)]:
            # Filter independent channels. Premultiplication would
            # otherwise pull the normal of each gap onto the cane.
            k = full.shape[0]//n
            data = full.reshape(n, k, n, k, 4).mean(axis=(1, 3))
            raw = Path(tmp) / 'map.png'
            Image.fromarray(np.rint(data.clip(0, 1)*255).astype(np.uint8)).save(raw)
            to = out / ('cane' + suffix + '.ktx2')
            subprocess.run([encoder, '-ktx2', '-uastc', '-linear', '-mipmap', '-uastc_level', '2',
                            '-max_threads', '3', str(raw), '-output_file', str(to)],
                           check=True, stdout=subprocess.DEVNULL)
            print(to.name, to.stat().st_size)
