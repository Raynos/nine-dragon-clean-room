# Lay out a look-loop round: 3x3 sheets of the two domes, the orbit strip, and the board of
# target over capture for the two mockup cameras. Called by capture.mjs.
#   python3 -I board.py <tag> <frames dir> <shots dir> <mockups dir> [dated]
import sys, os, json, datetime
from PIL import Image, ImageDraw, ImageFont

tag, frames, shots, mockups = sys.argv[1:5]
dated = len(sys.argv) > 5 and sys.argv[5] == 'dated'
cams = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cameras.json')))['cameras']


def font(size):
    for p in ('/System/Library/Fonts/Menlo.ttc', '/System/Library/Fonts/Helvetica.ttc'):
        try:
            return ImageFont.truetype(p, size)
        except OSError:
            pass
    return ImageFont.load_default()


def save(img, path, cap=490_000):
    q = 88
    while True:
        img.save(path, 'JPEG', quality=q, optimize=True)
        if os.path.getsize(path) <= cap or q <= 50:
            return
        q -= 6


def sheet(ids, cols, cell_w, name, labels=None, src_prefix=None):
    imgs = []
    for i in ids:
        p = os.path.join(frames, f'{src_prefix or tag}-{i}.jpg')
        if not os.path.exists(p):
            return
        imgs.append(Image.open(p).convert('RGB'))
    w, h = imgs[0].size
    cell_h = round(cell_w * h / w)
    rows = (len(imgs) + cols - 1) // cols
    out = Image.new('RGB', (cols * cell_w, rows * cell_h), (8, 9, 11))
    d = ImageDraw.Draw(out)
    f = font(max(11, cell_w // 40))
    for k, im in enumerate(imgs):
        x, y = (k % cols) * cell_w, (k // cols) * cell_h
        out.paste(im.resize((cell_w, cell_h), Image.LANCZOS), (x, y))
        d.text((x + 6, y + 5), (labels[k] if labels else ids[k]), fill=(240, 236, 220), font=f, stroke_width=2, stroke_fill=(0, 0, 0))
    save(out, os.path.join(shots, name))


for group in ('stand', 'focus'):
    ids = [c['id'] for c in cams if c['group'] == group]
    sheet(ids, 3, 640, f'{tag}-{group}.jpg')
sheet([c['id'] for c in cams if c['group'] == 'orbit'], 4, 480, f'{tag}-orbit.jpg')
sheet(['hero', 'a1-front', 'a2-left', 'a3-right', 'a4-back'], 5, 300, f'{tag}-phone.jpg', src_prefix=f'{tag}-p')

# the board: target over capture, same camera
hd, hp = os.path.join(shots, f'{tag}-hero-d.jpg'), os.path.join(shots, f'{tag}-hero-p.jpg')
if os.path.exists(hd) and os.path.exists(hp):
    md = Image.open(os.path.join(mockups, 'arrival-square-d.jpg')).convert('RGB')
    mp = Image.open(os.path.join(mockups, 'arrival-square-p.jpg')).convert('RGB')
    cd, cp = Image.open(hd).convert('RGB'), Image.open(hp).convert('RGB')
    W = 1100
    hd1 = round(W * md.height / md.width)
    hd2 = round(W * cd.height / cd.width)
    H = hd1 + hd2
    wp = round(H / 2 * 0 + (H * mp.width / mp.height))  # portrait cells are the full height
    wp2 = round(H * cp.width / cp.height)
    out = Image.new('RGB', (W + wp + wp2, H), (8, 9, 11))
    out.paste(md.resize((W, hd1), Image.LANCZOS), (0, 0))
    out.paste(cd.resize((W, hd2), Image.LANCZOS), (0, hd1))
    out.paste(mp.resize((wp, H), Image.LANCZOS), (W, 0))
    out.paste(cp.resize((wp2, H), Image.LANCZOS), (W + wp, 0))
    d = ImageDraw.Draw(out)
    f = font(20)
    for txt, xy in (('TARGET (mockup)', (10, 8)), (f'CAPTURE {tag}', (10, hd1 + 8)), ('TARGET', (W + 10, 8)), (f'CAPTURE {tag}', (W + wp + 10, 8))):
        d.text(xy, txt, fill=(240, 236, 220), font=f, stroke_width=3, stroke_fill=(0, 0, 0))
    save(out, os.path.join(shots, f'{tag}-board.jpg'), 700_000)
    if dated:
        day = datetime.date.today().isoformat()
        save(cd, os.path.join(shots, f'{day}-{tag}-desktop.jpg'), 600_000)
        save(cp, os.path.join(shots, f'{day}-{tag}-phone.jpg'), 600_000)
