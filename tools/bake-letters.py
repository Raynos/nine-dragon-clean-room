"""Pack only the glyphs used by the game, keeping the two original type styles.

From the repository root after pnpm install
uv run --with 'fonttools[woff]==4.69.1' --with brotli==1.2.1 tools/bake-letters.py
The browser and Pages use the checked-in WOFF2s directly.
"""
from pathlib import Path
import re

from fontTools import subset
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"
OUT = SRC / "look/letters"
OUT.mkdir(exist_ok=True)
SIGNS = (SRC / "look/signs.ts").read_text()
CHARS = re.compile(r"[\u3000-\u303f\u3400-\u9fff\uff01-\uff60]")
BASE = set(map(chr, range(32, 127))) | set("·’“”–—…")
city = set()
for source in [*SRC.rglob("*.ts"), *SRC.rglob("*.css"), *SRC.rglob("*.json"), *(ROOT / "pages").rglob("*.ts"), *(ROOT / "pages").rglob("*.html"), *ROOT.glob("docs/v2/stack-plan.*.mjs"), *(ROOT / "story").rglob("*.json")]:
    city.update(CHARS.findall(source.read_text()))
brush = set("升")
for sign in re.findall(r"\{ id: [^{}]+\}", SIGNS):
    if "font: 'kai'" in sign:
        brush.update(CHARS.findall(sign))


def shapes(face, points):
    cmap, glyphs = face.getBestCmap(), face.getGlyphSet()
    result = {}
    for u in points:
        glyph = glyphs[cmap[u]]
        pen = DecomposingRecordingPen(glyphs)
        glyph.draw(pen)
        result[u] = (glyph.width, pen.value)
    return result


def bake(package, weight, style, letters):
    folder = ROOT / "node_modules/@fontsource" / package
    name = f"Nine Dragon {style}"
    license_text = (folder / "LICENSE").read_text()
    sources = folder / "files"
    face = TTFont(sources / f"{package}-chinese-traditional-{weight}-normal.woff2", recalcTimestamp=False)
    wanted = set(map(ord, BASE | letters))
    missing = wanted - set(face.getBestCmap())
    # Fontsource contains a few uncommon characters in the numbered Google
    # slices only, including the red chariot and knight on Seven's board.
    for path in sorted(sources.glob(f"{package}-[0-9]*-{weight}-normal.woff2")):
        if not missing:
            break
        other = TTFont(path)
        cmap = other.getBestCmap()
        for u in sorted(missing.intersection(cmap)):
            key = f"extra{u:x}"
            glyph = other["glyf"][cmap[u]]
            if glyph.isComposite() or other["head"].unitsPerEm != face["head"].unitsPerEm:
                raise ValueError(f"{path} has an incompatible {chr(u)}")
            face["glyf"][key] = glyph
            for table in ("hmtx", "vmtx"):
                face[table][key] = other[table][cmap[u]]
            for table in face["cmap"].tables:
                if table.isUnicode():
                    table.cmap[u] = key
            missing.remove(u)
    if missing:
        raise ValueError(f"{name} is missing {''.join(map(chr, sorted(missing)))}")
    original = shapes(face, wanted)
    options = subset.Options()
    options.drop_tables += ["BASE", "vhea", "vmtx", "STAT"]
    # Horizontal canvas labels at large type. Vertical signs stack individual characters.
    options.layout_features = []
    options.hinting = False
    keep = subset.Subsetter(options=options)
    keep.populate(unicodes=wanted)
    keep.subset(face)
    # Preserve copyright and carry the license inside each renamed derivative.
    face["name"].names = [n for n in face["name"].names if n.nameID in (0, 5, 14)]
    for i, v in {1: name, 2: "Regular", 3: name + " subset", 4: name, 6: name.replace(" ", ""), 13: license_text}.items():
        face["name"].setName(v, i, 3, 1, 0x409)
    face.flavor = "woff2"
    path = OUT / f"{style.lower()}.woff2"
    face.save(path)
    read = TTFont(path)
    assert wanted.issubset(read.getBestCmap()) and "SIL OPEN FONT LICENSE" in read["name"].getDebugName(13)
    assert original == shapes(read, wanted), f"{name} changed letter shapes or spacing"
    print(name, len(wanted), "characters,", path.stat().st_size, "bytes")
    return f"{name} uses {package} {weight} from Fontsource.\n{read['name'].getDebugName(0)}\n{license_text}"


notices = [bake("noto-serif-tc", 900, "Song", city), bake("lxgw-wenkai-tc", 700, "Kai", brush)]
(OUT / "LICENSES.txt").write_text("\n\n".join(notices))
