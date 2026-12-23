"""Write the painted colour of a packed head's neck into its head.json: bare skin of the body under it takes that tone (src/faces/worn.ts).

    python tools/faces/neck.py src/faces/heads/x ...
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

from mesh import raster

linear = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


def one_skin(image: Image.Image, p, tri, uv, chin) -> Image.Image:
    """Bring throat and nape to the tone of the jaw: the throat is painted in the chin's shadow, the nape is the bare model's. Pores and folds stay."""
    x, y, z = p.T
    colour = linear(np.asarray(image) / 255.)
    at, bary, _ = raster(uv * image.size, -p[:, 2], tri, *image.size)
    on = at >= 0
    px, py, pz = (p[tri[at[on]]] * bary[on][..., None]).sum(1).T
    jaw = (py > chin[1] + 6) & (py < chin[1] + 50) & (np.abs(px) > 26) & (pz > -45)
    tone = np.median(colour[on][jaw], 0)
    # from just under the chin in front, and at the back from the hair down
    start = chin[1] - 2 + 78 * np.clip((-pz - 66) / 26, 0, 1)
    much = np.zeros(at.shape)
    much[on] = np.clip((start - py) / 22, 0, 1)
    s = image.size[0] / 2048 * 26
    there = gaussian_filter(on.astype(float), s) + 1e-6
    soft = np.stack([gaussian_filter(colour[..., i] * on, s) / there for i in range(3)], -1)
    colour *= (tone / np.maximum(soft, .01)) ** (.9 * much[..., None])
    back = np.where(colour <= .0031308, colour * 12.92, 1.055 * np.maximum(colour, 1e-6) ** (1 / 2.4) - .055)
    return Image.fromarray(np.rint(np.clip(back, 0, 1) * 255).astype('uint8'))


def neck(to: Path, color: Path) -> list[float]:
    """The middle colour between the chin and the collar, linear, before sun. `color`: the painted skin, as pack.py leaves it before it is compressed"""
    head = json.loads((to / 'head.json').read_text())
    part, chin = head['parts']['play'], head['lips']['chin'][1]
    data = (to / f"{part['file']}.bin").read_bytes() if (to / f"{part['file']}.bin").exists() else (to / part['file']).read_bytes()
    at, count, reach = part['place']
    y = np.frombuffer(data, np.int16, count, at).reshape(-1, 3)[:, 1] * reach / 32767
    uv = np.frombuffer(data, np.uint16, part['uv'][1], part['uv'][0]).reshape(-1, 2) / 65535
    image = np.asarray(Image.open(color).convert('RGB')) / 255
    h, w = image.shape[:2]
    u = uv[(y < chin - 8) & (y > chin - 45)]
    c = image[np.clip((u[:, 1] * h).astype(int), 0, h - 1), np.clip((u[:, 0] * w).astype(int), 0, w - 1)]
    head['skin'] = np.round(np.median(linear(c), 0), 4).tolist()
    (to / 'head.json').write_text(json.dumps(head, separators=(',', ':'), ensure_ascii=False) + '\n')
    return head['skin']


if __name__ == '__main__':
    for folder, color in zip(sys.argv[1::2], sys.argv[2::2]):
        print(Path(folder).name, neck(Path(folder), Path(color)))
