"""The pictures of catalogue props, for make.mjs.
  python3 -I pictures.py out <folder> <glb>...     every picture inside each glb, as raw RGBA: <folder>/<glb's number>-<picture's number>.rgba
  python3 -I pictures.py words <picture.rgba> <json>  other words on a sign: {"clear": [l,t,r,b], "like": [l,t,r,b]} covers them with a clean part
                                                   of the same picture; {"write", "at": [x,y], "high", "colour", "gap"} writes, about that
                                                   middle or, with "left", from there on. In parts of the picture
  python3 -I pictures.py in <raw> <wide> <high> <file.webp> [quality]"""
import json, os, struct, sys
from io import BytesIO
from PIL import Image, ImageDraw, ImageFont, ImageOps

if sys.argv[1] == 'out':
    folder = sys.argv[2]
    for n, path in enumerate(sys.argv[3:]):
        b = open(path, 'rb').read()
        long = struct.unpack('<I', b[12:16])[0]
        j, data = json.loads(b[20:20 + long]), b[28 + long:]
        for i, im in enumerate(j.get('images', [])):
            v = j['bufferViews'][im['bufferView']]
            at = v.get('byteOffset', 0)
            p = Image.open(BytesIO(data[at:at + v['byteLength']])).convert('RGBA')
            with open(os.path.join(folder, f'{n}-{i}.rgba'), 'wb') as f:
                f.write(struct.pack('<II', *p.size) + p.tobytes())
elif sys.argv[1] == 'words':
    b = open(sys.argv[2], 'rb').read()
    w, h = struct.unpack('<II', b[:8])
    p = Image.frombytes('RGBA', (w, h), b[8:])
    box = lambda q: (round(q[0] * w), round(q[1] * h), round(q[2] * w), round(q[3] * h))
    for o in json.loads(sys.argv[3]):
        if 'clear' in o:
            l, t, r, d = box(o['clear'])
            clean, cover = p.crop(box(o['like'])), Image.new('RGBA', (r - l, d - t))
            cw, ch = clean.size
            for y in range(0, d - t, ch):  # laid out like tiles, every other one mirrored: no seams
                for x in range(0, r - l, cw):
                    q = ImageOps.mirror(clean) if x // cw % 2 else clean
                    cover.paste(ImageOps.flip(q) if y // ch % 2 else q, (x, y))
            p.paste(cover, (l, t))
        if 'write' in o:
            # (the whole face the game's letters are cut from: the game's own file only holds what its sources write)
            song = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../node_modules/@fontsource/noto-serif-tc/files/noto-serif-tc-chinese-traditional-900-normal.woff2')
            font, gap = ImageFont.truetype(song, round(o['high'] * h)), o.get('gap', 0) * o['high'] * h
            wide = sum(font.getlength(c) + gap for c in o['write']) - gap
            x, y, draw = o['at'][0] * w - (0 if o.get('left') else wide / 2), o['at'][1] * h, ImageDraw.Draw(p)
            for c in o['write']:
                if c != ' ' and font.getmask(c).getbbox() is None:
                    raise SystemExit(f'the song letters have no {c}')
                draw.text((x, y), c, font=font, fill=o['colour'], anchor='lm')
                x += font.getlength(c) + gap
    open(sys.argv[2], 'wb').write(struct.pack('<II', w, h) + p.tobytes())
else:
    raw, w, h, to = sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
    Image.frombytes('RGBA', (w, h), open(raw, 'rb').read()).convert('RGB').save(to, quality=int(sys.argv[6]) if len(sys.argv) > 6 else 86, method=6)
