"""How near a shot of a head comes to its approved picture, in the same pose and lens.

    FACE_MODEL=face_landmarker.task python tools/faces/like.py approved.jpg shot.png...

First the twelve distances of faces.md's check 1, then how wide the face is at ten heights and how full the lips are.
The same finder looks at every picture. Give shots of one head in several lights: it moves by a few percent with the light
alone, so what counts is the average.
"""
import os
import sys

import numpy as np
from PIL import Image

from points import points

TWELVE = [('outer eye corners', 33, 263), ('inner eye corners', 133, 362), ('eye length', (33, 263), (133, 362)), ('eye opening', (159, 386), (145, 374)),
          ('nose width', 129, 358), ('nose length', 168, 2), ('nose to upper lip', 2, 0), ('mouth width', 61, 291), ('lip height', 0, 17),
          ('lower lip to chin', 17, 152), ('eyes to mouth', None, 13), ('cheek to cheek', 116, 345)]
WIDE = [('temple', 54, 284), ('eye height', 127, 356), ('cheekbone', 234, 454), ('ear lobe', 132, 361), ('mouth height', 58, 288), ('jaw corner', 172, 397),
        ('below the lip', 136, 365), ('side of the chin', 150, 379), ('chin', 149, 378), ('tip of the chin', 176, 400), ('upper lip', 0, 13), ('lower lip', 14, 17)]


def far(p, a, b):
    if a is None:  # from the middle of the eyes
        return np.linalg.norm((p[133] + p[362]) / 2 - p[b])
    if isinstance(a, tuple):
        return np.mean([np.linalg.norm(p[i] - p[j]) for i, j in zip(a, b)])
    return np.linalg.norm(p[a] - p[b])


def main(approved, *shots):
    def find(f):
        return points(os.environ['FACE_MODEL'], Image.open(f))

    def of(p, rows):
        return np.array([far(p, a, b) for _, a, b in rows])

    goal, seen = find(approved), [p for p in map(find, shots) if p is not None]
    if goal is None or len(seen) < len(shots):
        raise SystemExit('no face in the approved picture' if goal is None else f'a face was found in only {len(seen)} of {len(shots)} shots')
    # one size for each shot, from the twelve
    size = [np.exp(np.median(np.log(of(goal, TWELVE) / of(p, TWELVE)))) for p in seen]
    for title, rows in ('the twelve distances', TWELVE), ('how wide the face is, and the lips', WIDE):
        off = 100 * (np.exp(np.mean([np.log(of(p, rows) * k / of(goal, rows)) for p, k in zip(seen, size)], 0)) - 1)
        print(title)
        for (name, *_), e in zip(rows, off):
            print(f'  {name:20}{e:+6.1f}%')
        print(f'  within 3%: {(np.abs(off) <= 3).sum()} of {len(rows)}, average {np.abs(off).mean():.1f}%, over {len(seen)} shots')


if __name__ == '__main__':
    main(*sys.argv[1:])
