"""Turns a painted page into a picture that stays compressed on the graphics card (src/look/pictures.ts); it lies beside the .webp, which stays as its source.

  python3 -I tools/look/catalogue/compress.py <basisu> src/look/catalogue/<name>.webp ...     after make.mjs has drawn the page
  python3 -I tools/look/catalogue/compress.py <basisu> flip src/look/green/<name>.webp ...    a picture that three would turn upside down while loading: it can't here
  (<name>-form.webp holds slopes, no colours: it is packed as plain numbers)

Needs Pillow and the basisu encoder (Apache-2.0). ETC1S: about 1.7 times the bytes of the webp to send, an eighth to a quarter of its memory on the card."""
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

encoder, *files = sys.argv[1:]
flip = files[0] == 'flip'
for file in map(Path, files[flip:]):
    with tempfile.TemporaryDirectory() as t:
        page = Image.open(file)
        page = page.convert('RGBA' if page.mode == 'RGBA' else 'RGB')
        assert page.size[0] % 4 == 0 and page.size[1] % 4 == 0, f'{file}: sides must be multiples of 4'
        if flip: page = page.transpose(Image.FLIP_TOP_BOTTOM)
        page.save(f'{t}/page.png')
        out = file.with_suffix('.ktx2')
        subprocess.run([encoder, '-ktx2', '-mipmap', *(['-linear'] if file.stem.endswith('-form') else []), '-etc1s', '-quality', '100', '-effort', '4', f'{t}/page.png', '-output_file', str(out)], check=True, stdout=subprocess.DEVNULL)
    print(file.stem, *page.size, page.mode, out.stat().st_size // 1024, 'KB')
