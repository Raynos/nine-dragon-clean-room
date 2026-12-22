"""Draw one column per type of lock. The last column holds the wet tendrils."""

import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt

FULL, BODY, FINE, LOOSE, WISP, BABY, FILL, SOLID, WET, ROOT, STRAY = range(11)


def atlas(path):
    rng = np.random.default_rng(91)
    h, w = 1536, 256
    y = np.linspace(0, 1, h)
    x = np.arange(w) + .5
    tiles = []
    for kind, count, diameter in [(FULL, 60, 5.7), (BODY, 58, 3.5), (FINE, 49, 2.6),
                                  (LOOSE, 39, 1.85), (WISP, 30, 1.55), (BABY, 42, 1.8), (WET, 5, 25.)]:
        tile = np.zeros((h, w, 4))
        baby = kind == BABY
        spread = .018 if kind == WET else [.017, .025, .045, .065, .093, .085][kind]
        for j in range(count):
            if j % 5 == 0:
                base = (j + 2.5) / count
                bend = rng.uniform(-1, 1) * spread * np.sin(y * rng.uniform(4, 9) + rng.uniform(0, 6))
                centre = base + bend + (0.5 - base) * np.sin(np.pi * y) * rng.uniform(.05, .42)
                light = rng.uniform(.15, .84)
            u = centre + ((j % 5 - 2) / count if kind < FINE else 0) + rng.normal(0, .015 if kind < FINE else .034) + rng.uniform(.01, spread + .01) * np.sin(y * rng.uniform(5, 14) + rng.uniform(0, 6))
            u += rng.normal(0, .11) * y ** 3
            u = .5 + .77 * (u - .5)
            if kind == WET:
                # Five hairs gather twice, with only the middle hair reaching the end.
                fan = .56 + .11 * np.sin(7 * y + .23 * j) + .46 * y ** 2
                u = .5 + (j - 2) * .185 * fan + .022 * np.sin(13 * y + 4 * j)
                u += (j - 2) * .045 * y ** 2
            start = rng.uniform(.01, .28 if baby else .075 if kind >= FINE else .032)
            if kind == WET:
                end = [.72, .88, .995, .81, .62][j]
            else:
                end = rng.uniform([.92, .84, .72, .6, .46, .52][kind], .996)
            root = np.clip((y - start) / (.11 if baby else .045), 0, 1)
            tip = np.clip((end - y) / (.14 if kind < FINE else .32), 0, 1)
            radius = .5 * diameter * rng.uniform(.68, 1.25) * tip ** .72 * root ** .62
            # Integrate the width of a hair over a texel, including the subpixel ends.
            d = x - w * u[:, None]
            r = radius[:, None]
            a = (np.minimum(.5, d + r) - np.maximum(-.5, d - r)).clip(0, 1)
            a *= (tip ** .35 * root ** .45 * np.clip((.436 - abs(u - .5)) * 6.2, 0, 1))[:, None]
            value = np.clip(light + rng.normal(0, .19) + .3 * (1 - tip) + .04 * np.sin(y * 20 + j), .08, 1)
            tile[:, :, 0] += (value[:, None] - tile[:, :, 0]) * a
            tile[:, :, 1] += (rng.uniform(.1, 1) - tile[:, :, 1]) * a
            tile[:, :, 2] += (rng.uniform(.04, .96) - tile[:, :, 2]) * a
            tile[:, :, 3] += (1 - tile[:, :, 3]) * a
        tile[:, :, :3] /= np.maximum(tile[:, :, 3:], 1e-8)
        # Extend fibre values into gaps so minification keeps the shine on sparse hairs.
        empty = tile[:, :, 3] < .02
        near = distance_transform_edt(empty, return_distances=False, return_indices=True)
        tile[empty, :3] = tile[near[0][empty], near[1][empty], :3]
        tiles.append(tile)
    pic = Image.fromarray(np.rint(np.concatenate(tiles, axis=1) * 255).astype('uint8'))
    pic.save(path, quality=92, method=6, exact=True)
