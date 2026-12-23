"""Turns the pages that make.mjs has drawn into pictures that stay compressed on the graphics card (src/look/pictures.ts).

  python3 -I tools/look/catalogue/compress.py <basisu> <folder with name.webp> <name> [<name> ...]    writes src/look/catalogue/<name>.ktx2

Needs Pillow and the basisu encoder (Apache-2.0). ETC1S: about 1.7 times the bytes of the webp to send, an eighth to a quarter of its memory on the card."""
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

OUT = Path(__file__).resolve().parents[3] / 'src/look/catalogue'
encoder, folder, *names = sys.argv[1:]
for name in names:
    with tempfile.TemporaryDirectory() as t:
        page = Image.open(f'{folder}/{name}.webp').convert('RGB')
        assert page.size[0] % 4 == 0 and page.size[1] % 4 == 0, f'{name}: sides must be multiples of 4'
        page.save(f'{t}/page.png')
        subprocess.run([encoder, '-ktx2', '-mipmap', '-etc1s', '-quality', '100', '-effort', '4', f'{t}/page.png', '-output_file', str(OUT / f'{name}.ktx2')], check=True, stdout=subprocess.DEVNULL)
    print(name, *page.size, (OUT / f'{name}.ktx2').stat().st_size // 1024, 'KB')
