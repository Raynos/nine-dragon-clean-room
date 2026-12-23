"""Bakes the painted signs of a street and of the market onto one sheet each, compressed on the graphics chip (src/look/pictures.ts). A place keeps
three megabytes that way, not a canvas and a plain picture for every set of signs. Where each sign lies is read from the lists in the two files.

  python3 -I tools/look/sheets.py <basisu>       after a sign has changed (src/screens/art), or its place on the sheet

Needs Pillow and the basisu encoder (Apache-2.0)."""
import re
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageStat

ROOT = Path(__file__).resolve().parents[2]
ART, PAGE = ROOT / 'src/screens/art', (2048, 1024)
SHEETS = [('src/look/street/signs.ts', 'signs', 'tubes', 4), ('src/look/market/prints.ts', 'prints', 'prints-tubes', 2)]


def laid(cuts, key, mode):
    """every sign in its place; what is see-through has the sign's own colour, so that no dark rim shows from afar"""
    page = Image.new(mode, PAGE)
    for cut in cuts:
        if not cut[key]: continue
        at = tuple(int(cut[k]) for k in 'xywh')
        sign = Image.open(ART / f'{cut[key]}.webp').convert('RGBA').resize(at[2:], Image.LANCZOS)
        if mode == 'RGB': page.paste(sign.convert('RGB'), at[:2], sign); continue
        solid = sign.getchannel('A').point(lambda a: 255 if a > 127 else 0)
        mean = tuple(round(c) for c in ImageStat.Stat(sign.convert('RGB'), solid).mean)
        under = Image.new('RGB', sign.size, mean); under.paste(sign.convert('RGB'), (0, 0), sign.getchannel('A').point(lambda a: 255 if a > 16 else 0))
        under.putalpha(sign.getchannel('A')); page.paste(under, at[:2])
    return page


def packed(page, out, *more):
    with tempfile.TemporaryDirectory() as t:
        page.transpose(Image.FLIP_TOP_BOTTOM).save(f'{t}/page.png')
        subprocess.run([sys.argv[1], '-ktx2', '-mipmap', '-etc1s', '-quality', '190', '-effort', '4', *more, f'{t}/page.png', '-output_file', str(out)], check=True, stdout=subprocess.DEVNULL)
    print(out.relative_to(ROOT), *page.size, page.mode, out.stat().st_size // 1024, 'KB')


for source, sheet, tubes, less in SHEETS:
    file = ROOT / source
    cuts = [m.groupdict() for m in re.finditer(r"\w+: \{ art: '(?P<art>[^']+)',(?: tubes: '(?P<early>[^']+)',)? x: (?P<x>\d+), y: (?P<y>\d+), w: (?P<w>\d+), h: (?P<h>\d+)(?:[^{}]*?tubes: '(?P<late>[^']+)')?", file.read_text())]
    for cut in cuts: cut['tubes'] = cut['early'] or cut['late']
    print(source, len(cuts), 'signs,', sum(1 for c in cuts if c['tubes']), 'with tubes')
    packed(laid(cuts, 'art', 'RGBA'), file.with_name(f'{sheet}.ktx2'))
    packed(laid(cuts, 'tubes', 'RGB').resize((PAGE[0] // less, PAGE[1] // less), Image.LANCZOS), file.with_name(f'{tubes}.ktx2'), '-linear')
