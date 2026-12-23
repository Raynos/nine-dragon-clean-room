"""The three pictures of a head's skin as files that stay compressed on the graphics card (read by src/look/pictures.ts).

  python3 -I tools/faces/compress.py <basisu> <folder with who/{color,detail,mask}.webp> who [who ...]

Writes src/faces/heads/who/{color,detail,mask}.ktx2 and {..}-half.ktx2 of half the side, for whoever is not seen from close by.
Needs Pillow and the basisu encoder (Apache-2.0). ETC1S for all of them: an eighth of the memory on Macs and phones, a quarter on most PCs.
Ren Tao and Zhen, whom the lens gets nearest to, keep the relief of their skin as it is, detail.webp: in UASTC it would be over the 2 MB a file may have."""
import shutil
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

OUT = Path(__file__).resolve().parents[2] / 'src/faces/heads'
NEAREST = ('ren-tao', 'zhen')


def pack(encoder, folder, who, kind, half):
    if who in NEAREST and kind == 'detail' and not half:
        return Path(shutil.copy(f'{folder}/{who}/{kind}.webp', OUT / who)).stat().st_size
    with tempfile.TemporaryDirectory() as t:
        image = Image.open(f'{folder}/{who}/{kind}.webp').convert('RGB')
        if half:
            image = image.resize((image.width // 2, image.height // 2), Image.LANCZOS)
        assert image.width % 4 == 0 and image.height % 4 == 0, f'{who} {kind}: sides must be multiples of 4'
        image.save(f'{t}/picture.png')
        to = OUT / who / f'{kind}{"-half" if half else ""}.ktx2'
        subprocess.run([encoder, '-ktx2', '-mipmap', *([] if kind == 'color' else ['-linear']), '-etc1s', '-quality', '100', '-effort', '4', f'{t}/picture.png', '-output_file', str(to)], check=True, stdout=subprocess.DEVNULL)
        return to.stat().st_size


if __name__ == '__main__':
    encoder, folder, *people = sys.argv[1:]
    with ThreadPoolExecutor(2) as pool:
        for who in people:
            sizes = list(pool.map(lambda a: pack(encoder, folder, who, *a), [(k, h) for h in (False, True) for k in ('color', 'detail', 'mask')]))
            print(who, 'near', sum(sizes[:3]) // 1024, 'KB, half', sum(sizes[3:]) // 1024, 'KB', flush=True)
