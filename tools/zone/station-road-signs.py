"""Draws the painted faces of Station Road into one picture: the station's name, its upright boards and clock, Tsang's posters and the painting on the wall.

From the repository root after pnpm install:
uv run --with 'fonttools[woff]==4.69.1' --with brotli==1.2.1 --with pillow --with numpy tools/zone/station-road-signs.py
The page uses the checked-in picture (src/districts/station-road/signs.webp); where each face lies on it stands in signs.ts.
"""
import math
import tempfile
from pathlib import Path

import numpy as np
from fontTools.ttLib import TTFont
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "src/districts/station-road/signs.webp"
SIZE = 2048
TMP = Path(tempfile.mkdtemp())
RND = np.random.default_rng(24)


def font(package, weight, px, letters, script="chinese-traditional"):
    """the first of the package's files that has all the letters"""
    files = ROOT / "node_modules/@fontsource" / package / "files"
    for f in [files / f"{package}-{script}-{weight}-normal.woff2", *sorted(files.glob(f"{package}-*-{weight}-normal.woff2"))]:
        if f.exists():
            t = TTFont(f)
            if all(ord(c) in t.getBestCmap() for c in letters):
                t.flavor = None
                to = TMP / (f.stem + ".ttf")
                if not to.exists():
                    t.save(to)
                return ImageFont.truetype(str(to), px)
    raise SystemExit(f"{package} has not all of {letters}")


def noise(w, h, step):
    small = RND.random((max(2, h // step), max(2, w // step)))
    return Image.fromarray((small * 255).astype("uint8")).resize((w, h), Image.BICUBIC)


def worn(im, how=0.35, dirt=(38, 26, 16)):
    """rain has run down it, and the paint is thin in places"""
    w, h = im.size
    mask = ImageChops.multiply(noise(w, h, 90), noise(w, h, 14)).point(lambda v: int(min(255, v * how * 1.6)))
    runs = Image.fromarray((RND.random((1, max(2, w // 5))) ** 5 * 255).astype("uint8")).resize((w, h), Image.BICUBIC).point(lambda v: int(v * how * 0.7))
    return Image.composite(Image.new("RGB", (w, h), dirt), im, ImageChops.lighter(mask, runs))


def text(im, at, words, f, fill, spread=0, anchor="mm", halo=None):
    d = ImageDraw.Draw(im)
    if halo:
        glow = Image.new("L", im.size, 0)
        ImageDraw.Draw(glow).text(at, words, font=f, fill=255, anchor=anchor)
        glow = glow.filter(ImageFilter.GaussianBlur(halo[1]))
        im.paste(Image.new("RGB", im.size, halo[0]), (0, 0), glow.point(lambda v: min(255, int(v * 0.9))))
    d.text(at, words, font=f, fill=fill, anchor=anchor, stroke_width=spread, stroke_fill=fill)


def name():
    im = Image.new("RGB", (1664, 295), (64, 13, 9))
    d = ImageDraw.Draw(im)
    d.rectangle((12, 12, 1651, 282), outline=(214, 160, 76), width=5)
    f = font("noto-serif-tc", 900, 216, "東崖站")
    for i, c in enumerate("東崖站"):
        text(im, (190 + i * 262, 146), c, f, (255, 236, 190), 1, halo=((255, 128, 40), 20))
    e = font("noto-serif-tc", 900, 104, "EASTCLIFF", "latin")
    text(im, (1225, 148), "EAST CLIFF", e, (255, 226, 170), 0, halo=((255, 128, 40), 13))
    return im


def blade():
    im = Image.new("RGB", (320, 1126), (64, 13, 9))
    ImageDraw.Draw(im).rectangle((12, 12, 307, 1113), outline=(214, 160, 76), width=5)
    f = font("noto-serif-tc", 900, 244, "東崖站")
    for i, c in enumerate("東崖站"):
        text(im, (160, 205 + i * 338), c, f, (255, 236, 190), 1, halo=((255, 128, 40), 20))
    return im


def clock():
    n = 1024
    im = Image.new("RGB", (n, n), (244, 226, 180))
    d = ImageDraw.Draw(im)
    for i in range(60):
        a, big = math.tau * i / 60, i % 5 == 0
        r = 400 if big else 446
        d.line([(n / 2 + math.sin(a) * r, n / 2 - math.cos(a) * r), (n / 2 + math.sin(a) * 474, n / 2 - math.cos(a) * 474)], fill=(24, 20, 16), width=22 if big else 7)
    # (the city stands at 18.64 hours)
    for at, long, wide in ((18.64 / 12, 250, 34), (0.64, 385, 22)):
        a = math.tau * at
        d.line([(n / 2 - math.sin(a) * 70, n / 2 + math.cos(a) * 70), (n / 2 + math.sin(a) * long, n / 2 - math.cos(a) * long)], fill=(16, 14, 12), width=wide)
    d.ellipse((n / 2 - 34, n / 2 - 34, n / 2 + 34, n / 2 + 34), fill=(16, 14, 12))
    return worn(im, 0.16).resize((512, 512), Image.LANCZOS)


# The painting on the posters: portrait, 2 to 3, with an empty red band from BAND down. Another one is another line here
PICTURE, BAND = ROOT / "tools/zone/station-road-gloves.webp", 0.695


def painting(w, h):
    """the painting at this width; under it goes more of its red"""
    im = Image.open(PICTURE).convert("RGB").resize((w, w * 3 // 2), Image.LANCZOS)
    page = Image.new("RGB", (w, h), im.getpixel((w // 2, w * 3 // 2 - 6)))
    page.paste(im, (0, 0))
    return page


def poster(after):
    w, h = 512, 737
    im = painting(w, h)
    top = int(w * 1.5 * BAND)
    text(im, (w // 2, (top + h) // 2 - 26), "全勝", font("lxgw-wenkai-tc", 700, 128, "全勝"), (250, 224, 150), 4)
    text(im, (w // 2, h - 36), "拳館", font("lxgw-wenkai-tc", 700, 36, "拳館"), (250, 224, 150), 1)
    ImageDraw.Draw(im).rectangle((6, 6, w - 7, h - 7), outline=(120, 18, 14), width=8)
    if after:
        band = Image.new("RGB", (w + 40, 150), (226, 214, 184))
        text(band, (w // 2 + 20, 72), "四十一勝一負", font("lxgw-wenkai-tc", 700, 80, "四十一勝一負"), (26, 22, 20), 3)
        im.paste(band.rotate(-2, expand=False, fillcolor=(226, 214, 184)).crop((20, 8, w + 20, 142)), (0, 540))
    return worn(im, 0.3)


def mural():
    w, h = 610, 944
    im = painting(w, h)
    text(im, (w // 2, (int(w * 1.5 * BAND) + h) // 2), "全勝", font("lxgw-wenkai-tc", 700, 230, "全勝"), (244, 214, 140), 6)
    return worn(im, 0.6, (120, 112, 96))


def board(words, fg, bg):
    im = Image.new("RGB", (820, 256), bg)
    ImageDraw.Draw(im).rectangle((10, 10, 809, 245), outline=fg, width=6)
    f = font("lxgw-wenkai-tc", 700, 178, words)
    for i, c in enumerate(words):
        text(im, (820 * (i + 0.5) / len(words), 128), c, f, fg, 3)
    return worn(im, 0.3)


def plate(number):
    """a portal's number in enamel, chipped at the screws"""
    im = Image.new("RGB", (256, 320), (214, 206, 180))
    d = ImageDraw.Draw(im)
    d.rectangle((10, 10, 245, 309), outline=(28, 46, 62), width=9)
    text(im, (128, 158), number, font("noto-serif-tc", 900, 250, "67", "latin"), (28, 46, 62))
    for x, y in ((26, 26), (230, 26), (26, 294), (230, 294)):
        d.ellipse((x - 17, y - 15, x + 16, y + 19), fill=(92, 44, 22))
    return worn(im, 0.5, (96, 58, 32))


def tea():
    """the lit box in the passage beside the station: tea, that way"""
    im = Image.new("RGB", (400, 400), (52, 74, 40))
    ImageDraw.Draw(im).rectangle((14, 14, 385, 385), outline=(230, 214, 150), width=8)
    text(im, (200, 192), "茶", font("lxgw-wenkai-tc", 700, 300, "茶"), (255, 240, 190), 5, halo=((190, 220, 90), 18))
    return im


def written(d, at, line, px, fill):
    """one sign after the other, for the font keeps its commas in another file. A comma and a full stop are drawn: they lie low on the left of their square"""
    for i, c in enumerate(line):
        x, y = at[0] + (i - (len(line) - 1) / 2) * px, at[1]
        if c in "，。":
            x, y, r = x - px * 0.28, y + px * 0.3, px * 0.09
            if c == "。":
                d.ellipse((x - r, y - r, x + r, y + r), outline=fill, width=max(2, px // 24))
            else:
                d.line([(x + r * 0.6, y - r), (x + r * 0.5, y + r * 0.4), (x - r * 0.6, y + r * 1.7)], fill=fill, width=max(3, px // 14))
        else:
            d.text((x, y), c, font=font("lxgw-wenkai-tc", 700, px, c), fill=fill, anchor="mm")


def slate(words):
    """The inside of Miss Chau's cupboard door: chalk on slate. Without words it has been wiped, and one sees that something stood there"""
    im = worn(Image.new("RGB", (512, 320), (34, 42, 40)), 0.25, (58, 66, 62))
    ink = Image.new("L", im.size, 0)
    for line, y, px in (("任濤勝任真。", 112, 82), ("二百。", 226, 92)):
        written(ImageDraw.Draw(ink), (270, y), line, px, 255)
    grain = noise(512, 320, 2).point(lambda v: 255 if v > 92 else 70)
    if words:
        ink = ImageChops.multiply(ink.filter(ImageFilter.GaussianBlur(0.7)), grain)
    else:
        ink = ImageChops.lighter(ink.filter(ImageFilter.GaussianBlur(9)).point(lambda v: v // 5), noise(512, 320, 60).point(lambda v: v // 9))
    im.paste(Image.new("RGB", im.size, (228, 226, 214)), (0, 0), ink)
    return im.convert("RGBA")


def slip(lines, px, torn, back=False):
    """a slip of paper, torn down one side: Kang's square hand"""
    w, h = 200, 180
    im = worn(Image.new("RGB", (w, h), (222, 204, 160) if not back else (206, 188, 146)), 0.18, (150, 118, 76)).convert("RGBA")
    for i, line in enumerate(lines):
        written(ImageDraw.Draw(im), (w / 2, h * (i + 0.5) / len(lines)), line, px, (26, 30, 52, 255))
    edge, cut = np.cumsum(RND.normal(0, 1.5, h)), Image.new("L", (w, h), 255)
    for y, e in enumerate(edge - edge.mean()):
        x = 7 + max(-6.0, min(8.0, e))
        ImageDraw.Draw(cut).line([(0, y), (x, y)] if torn == "left" else [(w - x, y), (w, y)], fill=0)
    im.putalpha(cut)
    return im


page = Image.new("RGB", (SIZE, SIZE), (40, 34, 28))
for im, at in ((name(), (0, 0)), (blade(), (1720, 0)), (clock(), (0, 320)), (poster(False), (540, 320)), (poster(True), (1080, 320)), (mural(), (0, 1100)), (board("拳館", (240, 206, 128), (92, 20, 14)), (640, 1100)), (board("售票", (236, 226, 190), (22, 62, 52)), (640, 1380)), (plate("6"), (640, 1660)), (plate("7"), (920, 1660))):
    page.paste(im, at)
page.paste(tea(), (1500, 1200))
page.save(OUT, quality=84, method=6)
odds = Image.new("RGBA", (1024, 512), (34, 42, 40, 255))
for im, at in ((slate(True), (0, 0)), (slate(False), (512, 0)), (slip(("康，看門的。", "押一個月工錢。", "不論"), 27, "right"), (0, 328)), (slip(("哪一天。",), 34, "left"), (208, 328)), (slip(("給戲班", "蓋屋頂。"), 40, "right", True), (416, 328))):
    odds.paste(im, at)
odds.save(OUT.with_name("odds.webp"), quality=86, method=6)
print(OUT.stat().st_size // 1024, "KB")
