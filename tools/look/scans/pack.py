"""Packs scanned surfaces into the two small files the game loads for each (row L2).

  python3 tools/look/scans/pack.py <folder of raw scans> <encoder> <out folder> [name ...]

Needs Pillow, numpy and the basisu encoder (Apache-2.0). Raw scans come from fetch.py.

  <name>.colour.ktx2   colour in RGB, height in A         ETC1S, sRGB
  <name>.relief.ktx2   slope x, slope y, roughness in RGB, shade in A   ETC1S, linear
"""
import json
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image

SIZE = 1024
SETS = json.loads((Path(__file__).parents[3] / 'src/look/scans/sets.json').read_text())['sets']


def layer(folder, name, mode):
    return np.asarray(Image.open(folder / f'{name}.jpg').convert(mode).resize((SIZE, SIZE), Image.LANCZOS))


def pack(raw, encoder, out, one):
    folder = raw / one['scan']
    colour, normal, arm = layer(folder, 'colour', 'RGB'), layer(folder, 'normal', 'RGB'), layer(folder, 'arm', 'RGB')
    height = layer(folder, 'height', 'L').astype(float)
    low, high = np.percentile(height, [0.2, 99.8])
    height = np.clip((height - low) / max(high - low, 1) * 255, 0, 255).astype(np.uint8)
    linear = (colour / 255.0) ** 2.2
    mean = [round(float(v), 4) for v in linear.mean((0, 1))]
    with tempfile.TemporaryDirectory() as tmp:
        a, b = Path(tmp) / 'a.png', Path(tmp) / 'b.png'
        Image.fromarray(np.dstack([colour, height])).save(a)
        Image.fromarray(np.dstack([normal[..., 0], normal[..., 1], arm[..., 1], arm[..., 0]])).save(b)
        done = lambda *args: subprocess.run([encoder, '-ktx2', '-mipmap', *args], check=True, stdout=subprocess.DEVNULL)
        done('-etc1s', '-quality', '80', '-effort', '4', str(a), '-output_file', str(out / f"{one['id']}.colour.ktx2"))
        done('-etc1s', '-linear', '-quality', '95', '-effort', '4', str(b), '-output_file', str(out / f"{one['id']}.relief.ktx2"))
    sizes = [(out / f"{one['id']}.{k}.ktx2").stat().st_size for k in ('colour', 'relief')]
    return one['id'], mean, round(float(arm[..., 1].mean() / 255), 3), sizes


if __name__ == '__main__':
    raw, encoder, out, *only = sys.argv[1:]
    Path(out).mkdir(parents=True, exist_ok=True)
    todo = [s for s in SETS if not only or s['id'] in only]
    total = 0
    with ThreadPoolExecutor(3) as pool:
        for name, mean, rough, sizes in pool.map(lambda s: pack(Path(raw), encoder, Path(out), s), todo):
            total += sum(sizes)
            print(f'{name:16} colour {sizes[0] / 1000:6.0f} kB  relief {sizes[1] / 1000:6.0f} kB  mean {mean}  rough {rough}', flush=True)
    print(f'{len(todo)} surfaces, {total / 1e6:.1f} MB')
