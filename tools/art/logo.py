"""The game's logo, drawn from the outlines of its own two letters (LXGW WenKai and Noto Serif TC, both OFL): pages/one/first/logo.svg.

From the repository root after pnpm install:  uv run --with 'fonttools[woff]==4.69.1' --with brotli==1.2.1 tools/art/logo.py
A picture of paths: no font has to come before it stands there.
"""
from pathlib import Path
import math

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[2]
FONTS = ROOT / "node_modules/@fontsource"


def face(folder, weight, char):
    for f in sorted((FONTS / folder / "files").glob(f"*-{weight}-normal.woff2")):
        font = TTFont(f)
        if ord(char) in font.getBestCmap():
            return font
    raise SystemExit(f"no {char} in {folder}")


def outline(font, char, size, x, y):
    glyphs, name, k = font.getGlyphSet(), font.getBestCmap()[ord(char)], size / font["head"].unitsPerEm
    pen = SVGPathPen(glyphs, ntos=lambda v: f"{v:.1f}".rstrip("0").rstrip("."))
    glyphs[name].draw(TransformPen(pen, (k, 0, 0, -k, x, y)))
    return pen.getCommands(), glyphs[name].width * k


def line(font, text, size, middle, y, apart):
    x, at = 0, []
    for c in text:
        if c == " ":
            x += size * 0.34
            continue
        at.append((c, x))
        x += outline(font, c, size, x, y)[1] + apart
    left = middle - (x - apart) / 2
    return "".join(outline(font, c, size, left + dx, y)[0] for c, dx in at), x - apart


def brush(cx, cy, r, start, turn, thick):
    """a ring drawn with one stroke of a brush: full where it begins, thin where it ends"""
    outer, inner = [], []
    for i in range(97):
        t = i / 96
        a = math.radians(start + turn * t)
        w = thick * (0.12 + 0.88 * min(1, t / 0.08) ** 0.6 * (1 - t) ** 0.55)
        wob = 1.6 * math.sin(i * 0.17) + 0.7 * math.sin(i * 0.43)
        for to, side in ((outer, 1), (inner, -1)):
            d = r + side * w / 2 + wob
            to.append((cx + d * math.cos(a), cy + d * math.sin(a)))
    return "M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in outer + inner[::-1]) + "Z"


SIZE = 318
nine = outline(face("lxgw-wenkai-tc", 700, "九"), "九", SIZE, 500 - SIZE + 8, 338)[0]
dragon = outline(face("lxgw-wenkai-tc", 700, "龍"), "龍", SIZE, 500 - 8, 338)[0]
name, long = line(face("noto-serif-tc", 900, "N"), "NINE DRAGON", 113, 500, 524, 6)
ring = brush(500, 218, 206, -52, 304, 30)
svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 592" role="img" aria-label="Nine Dragon">
<!-- made by tools/art/logo.py -->
<defs>
<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6dc"/><stop offset=".45" stop-color="#f4cd7e"/><stop offset=".56" stop-color="#c98a37"/><stop offset="1" stop-color="#ffe2a0"/></linearGradient>
<linearGradient id="r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6a48"/><stop offset=".5" stop-color="#e2331e"/><stop offset="1" stop-color="#9c150c"/></linearGradient>
<linearGradient id="o" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe2a0"/><stop offset=".6" stop-color="#c98a37"/><stop offset="1" stop-color="#7a4a18"/></linearGradient>
</defs>
<path fill="url(#o)" d="{ring}"/>
<g stroke-linejoin="round"><path fill="#180504" stroke="#180504" stroke-width="19" d="{nine}{dragon}"/><path fill="#f4cd7e" stroke="#f4cd7e" stroke-width="8" d="{nine}{dragon}"/><path fill="url(#r)" d="{nine}{dragon}"/></g>
<g stroke-linejoin="round"><path fill="#140b05" stroke="#140b05" stroke-width="11" d="{name}"/><path fill="url(#g)" d="{name}"/></g>
<path fill="url(#o)" d="M60 564 L455 559 L455 567 Z M940 564 L545 559 L545 567 Z"/><path fill="#e2331e" stroke="#f4cd7e" stroke-width="3" d="M500 543 L521 563 L500 583 L479 563 Z"/>
</svg>
'''
(ROOT / "pages/one/first/logo.svg").write_text(svg)
print("the name is", round(long), "wide;", len(svg) // 1024, "KB")
