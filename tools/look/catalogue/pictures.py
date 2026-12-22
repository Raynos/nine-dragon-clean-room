"""The pictures of catalogue props, for make.mjs.
  python3 -I pictures.py out <folder> <glb>...     every picture inside each glb, as raw RGBA: <folder>/<glb's number>-<picture's number>.rgba
  python3 -I pictures.py in <raw> <wide> <high> <file.webp> [quality]"""
import json, os, struct, sys
from io import BytesIO
from PIL import Image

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
else:
    raw, w, h, to = sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
    Image.frombytes('RGBA', (w, h), open(raw, 'rb').read()).convert('RGB').save(to, quality=int(sys.argv[6]) if len(sys.argv) > 6 else 86, method=6)
