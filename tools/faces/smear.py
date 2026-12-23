"""The hair's shadow that a sheet leaves on the neck, behind the jaw and under the ear: dark flecks there are neither hair nor beard."""
import numpy as np
from scipy.ndimage import gaussian_filter


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def smear(colour, pos, on):
    """how much of each texel is such a fleck, and the colour without them: the tone of the plain skin round it"""
    y, z, x = pos[..., 1], pos[..., 2], np.abs(pos[..., 0])
    size = len(colour) / 2048
    where = on * step(-22, -32, y) * step(-24, -36, z) * step(-108, -96, z) * step(14, 24, x) * step(-150, -140, y)
    lit = (colour @ [.3, .59, .11]).astype(np.float32)

    def around(values, weight, sigma):
        much = gaussian_filter(weight.astype(np.float32), sigma)
        return gaussian_filter((values * weight).astype(np.float32), sigma) / np.maximum(much, 1e-4)

    skin = on & (y < -20)
    level = around(lit, skin, 40 * size)
    fleck = step(.86, .68, around(lit, skin, 1.5 * size) / np.maximum(level, 1e-3)) * where
    fleck = np.clip(gaussian_filter(fleck.astype(np.float32), 5 * size) * 2.2, 0, 1) * where
    clean = skin * (1 - fleck) ** 4 + 1e-4 * skin
    fill = np.stack([around(colour[..., i], clean, 14 * size) for i in range(3)], 2)
    return fleck, (colour * (1 - fleck[..., None]) + fill * fleck[..., None]).astype(np.float32)
