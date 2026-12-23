"""The builder for our own models: boxes, turned things, rods and cloth, each wearing one of nine painted surfaces or a flat colour, saved as a .glb
that make.mjs reads. `painted` is the folder that holds surfaces/mockup.png. Lengths are metres, +y is up, +z the front. Used by fronts.py and things.py."""
import json, math, os, struct, sys
from io import BytesIO
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
PAINTED = sys.argv[1]
SURFACES = ['teak', 'red', 'green', 'cream', 'mosaic', 'terrazzo', 'brass', 'steel', 'plaster']
METAL = {'brass': (1, .38), 'steel': (.9, .5)}
ROUGH = {'red': .45, 'cream': .3, 'mosaic': .4, 'terrazzo': .5, 'green': .6}


def right_side_out(m):
    """turns every triangle that faces against its own normals: the game lights those from the wrong side, and they come out black"""
    for P, N, _, _, I in m.parts.values():
        for i in range(0, len(I), 3):
            a, b, c = I[i:i + 3]; u, v = [[P[q][k] - P[a][k] for k in range(3)] for q in (b, c)]; f = (u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0])
            if sum(f[k] * (N[a][k] + N[b][k] + N[c][k]) for k in range(3)) < -.3 * math.hypot(*f): I[i + 1], I[i + 2] = c, b


class Model:
    def __init__(self): self.parts, self.pictures = {}, {}

    def quad(self, m, a, b, c, d, uv=((0, 1), (1, 1), (1, 0), (0, 0)), tint=(1, 1, 1), n=None):
        """anticlockwise from outside, from the lower left"""
        u, v = [b[i] - a[i] for i in range(3)], [d[i] - a[i] for i in range(3)]
        if not any(u): u = [c[i] - d[i] for i in range(3)]
        k = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
        l = math.hypot(*k) or 1
        P, N, T, C, I = self.parts.setdefault(m, ([], [], [], [], []))
        s = len(P)
        P += [a, b, c, d]; N += n or [[q / l for q in k]] * 4; T += uv; C += [tint] * 4; I += [s, s + 1, s + 2, s, s + 2, s + 3]

    def face(self, m, o, right, up, w, h, tint, size=1.0):
        """a flat piece laid out in tiles of a metre, every other one mirrored, so that no seam shows"""
        nx, ny = max(1, math.ceil(w / size - .01)), max(1, math.ceil(h / size - .01))
        at = lambda x, y: [o[i] + right[i] * x + up[i] * y for i in range(3)]
        for i in range(nx):
            for j in range(ny):
                x0, x1, y0, y1 = i * size, min(w, (i + 1) * size), j * size, min(h, (j + 1) * size)
                a, b, c, d = .02, .02 + .96 * (x1 - x0) / size, .98, .98 - .96 * (y1 - y0) / size
                if i % 2: a, b = 1 - a, 1 - b
                if j % 2: c, d = 1 - c, 1 - d
                self.quad(m, at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1), ((a, c), (b, c), (b, d), (a, d)), tint)

    def box(self, m, lo, hi, tint=(1, 1, 1), skip='z', size=1.0):
        (x, y, z), (X, Y, Z) = lo, hi
        if 'Z' not in skip: self.face(m, (x, y, Z), (1, 0, 0), (0, 1, 0), X - x, Y - y, tint, size)
        if 'z' not in skip: self.face(m, (X, y, z), (-1, 0, 0), (0, 1, 0), X - x, Y - y, tint, size)
        if 'X' not in skip: self.face(m, (X, y, Z), (0, 0, -1), (0, 1, 0), Z - z, Y - y, tint, size)
        if 'x' not in skip: self.face(m, (x, y, z), (0, 0, 1), (0, 1, 0), Z - z, Y - y, tint, size)
        if 'Y' not in skip: self.face(m, (x, Y, Z), (1, 0, 0), (0, 0, -1), X - x, Z - z, tint, size)
        if 'y' not in skip: self.face(m, (x, y, z), (1, 0, 0), (0, 0, 1), X - x, Z - z, tint, size)

    def lathe(self, m, at, line, tint=(1, 1, 1), sides=12, axis='y', flat=1.0, tints=None):
        """`line` is (radius, height); `axis` x lays it along x, z makes it stand out from the wall"""
        def put(r, h, a):
            x, y, z = math.cos(a) * r, h, -math.sin(a) * r * flat
            q = (y, -x, z) if axis == 'x' else (x, -z, y) if axis == 'z' else (x, y, z)
            return [at[i] + q[i] for i in range(3)]
        for j in range(len(line) - 1):
            (r0, h0), (r1, h1) = line[j], line[j + 1]
            l = math.hypot(r1 - r0, h1 - h0) or 1; nr, nh = (h1 - h0) / l, (r0 - r1) / l
            for i in range(sides):
                a, b = i / sides * math.tau, (i + 1) / sides * math.tau
                n = []
                for t in (a, b, b, a):
                    o, q = put(0, 0, 0), put(nr, nh, t); n.append([q[k] - o[k] for k in range(3)])
                self.quad(m, put(r0, h0, a), put(r0, h0, b), put(r1, h1, b), put(r1, h1, a), ((i / sides, .9), ((i + 1) / sides, .9), ((i + 1) / sides, .1), (i / sides, .1)), tints[j] if tints else tint, n)

    def rod(self, m, a, b, r, tint=(1, 1, 1), sides=6):
        d = [b[i] - a[i] for i in range(3)]; l = math.hypot(*d); d = [q / l for q in d]
        u = [0, 0, 1] if abs(d[2]) < .9 else [1, 0, 0]
        cross = lambda p, q: [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]
        s = cross(d, u); k = math.hypot(*s); s = [q / k for q in s]; t = cross(d, s)
        out = lambda e: [s[i] * math.cos(e) + t[i] * math.sin(e) for i in range(3)]
        for i in range(sides):
            n0, n1 = out(i / sides * math.tau), out((i + 1) / sides * math.tau)
            self.quad(m, *[[p[i] + n[i] * r for i in range(3)] for p, n in ((a, n0), (a, n1), (b, n1), (b, n0))], ((.3, .3), (.6, .3), (.6, .6), (.3, .6)), tint, [n0, n1, n1, n0])

    def sheet(self, m, f, nu, nv, tint, stripes=None, both=True):
        """a cloth: f(u, v) gives its place, u from left to right, v from below"""
        for i in range(nu):
            for j in range(nv):
                q = [f(i / nu, j / nv), f((i + 1) / nu, j / nv), f((i + 1) / nu, (j + 1) / nv), f(i / nu, (j + 1) / nv)]
                c = stripes if stripes and i % 2 else tint; uv = ((.2, .8), (.8, .8), (.8, .2), (.2, .2))
                self.quad(m, *q, uv, c)
                if both: self.quad(m, q[1], q[0], q[3], q[2], uv, tuple(v * .6 for v in c))

    def save(self, path):
        right_side_out(self)
        data, views, accessors, prims, mats, images = bytearray(), [], [], [], [], []

        def view(b):
            while len(data) % 4: data.append(0)
            views.append({'buffer': 0, 'byteOffset': len(data), 'byteLength': len(b)}); data.extend(b); return len(views) - 1

        def put(rows, kind, code):
            flat = rows if kind == 'SCALAR' else [v for r in rows for v in r]
            accessors.append({'bufferView': view(struct.pack(f'<{len(flat)}{code}', *flat)), 'componentType': 5126 if code == 'f' else 5125, 'count': len(rows), 'type': kind}); return len(accessors) - 1
        for m, (P, N, T, C, I) in self.parts.items():
            im = self.pictures.get(m) or sheet_of(m); metal, rough = METAL.get(m, (0, ROUGH.get(m, .75)))
            q = {'name': m, 'pbrMetallicRoughness': {'metallicFactor': metal, 'roughnessFactor': rough}}
            if im:
                b = BytesIO(); im.save(b, 'PNG'); images.append({'name': m, 'mimeType': 'image/png', 'bufferView': view(b.getvalue())}); q['pbrMetallicRoughness']['baseColorTexture'] = {'index': len(images) - 1}
            mats.append(q)
            prims.append({'attributes': {'POSITION': put(P, 'VEC3', 'f'), 'NORMAL': put(N, 'VEC3', 'f'), 'TEXCOORD_0': put(T, 'VEC2', 'f'), 'COLOR_0': put([[max(0, min(1, v)) for v in c] for c in C], 'VEC3', 'f')}, 'indices': put(I, 'SCALAR', 'I'), 'material': len(mats) - 1})
        while len(data) % 4: data.append(0)
        j = json.dumps({'asset': {'version': '2.0', 'generator': 'Nine Dragon, tools/look/catalogue/fronts.py'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0}], 'meshes': [{'primitives': prims}], 'materials': mats,
                        'images': images, 'textures': [{'source': i} for i in range(len(images))], 'accessors': accessors, 'bufferViews': views, 'buffers': [{'byteLength': len(data)}]}).encode()
        j += b' ' * (-len(j) % 4)
        with open(path, 'wb') as f: f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(data)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(data), 0x004E4942) + data)


SHEET = Image.open(f'{PAINTED}/surfaces/mockup.png').convert('RGB')
def sheet_of(m):
    if m not in SURFACES: return None
    i, s = SURFACES.index(m), SHEET.size[0] / 3; e = s * .04
    return SHEET.crop(tuple(round(v) for v in (i % 3 * s + e, i // 3 * s + e, (i % 3 + 1) * s - e, (i // 3 + 1) * s - e))).resize((256, 256))


SONG = lambda h: ImageFont.truetype(os.path.join(HERE, '../../../src/look/letters/song.woff2'), h)
def board(text, latin, ink, ground, wide=768, high=160, upright=False):
    """A board's picture: big letters, small ones beside them, on old painted wood"""
    w, h = (high, wide) if upright else (wide, high); base = sheet_of('red').convert('L').resize((w, h)); im = Image.merge('RGB', [base.point(lambda v, g=g: min(255, int(g * (.55 + v / 190)))) for g in ground]); d = ImageDraw.Draw(im)
    for e, t in ((8, 3), (15, 1)): d.rectangle((e, e, w - e, h - e), outline=ink, width=t)
    n = len(text); size = round(min(high * .62, (wide * (.86 if upright else .56)) / (n * 1.12))); f = SONG(size)
    for c in text:
        if f.getmask(c).getbbox() is None: sys.exit(f'the song letters have no {c}')
    if upright: put = [(w / 2, (h - n * size * 1.16) / 2 + size * 1.16 * (i + .5), c, f) for i, c in enumerate(text)]
    else:
        small = SONG(round(high * .2)); lw = small.getlength(latin); big = n * size * 1.12; gap = high * .3 if latin else 0; x = (w - big - lw - gap) / 2
        put = [(x + size * 1.12 * (i + .5), h * .5, c, f) for i, c in enumerate(text)] + ([(x + big + gap + lw / 2, h * .52, latin, small)] if latin else [])
    halo = Image.new('L', (w, h)); g = ImageDraw.Draw(halo)
    for x, y, c, q in put: g.text((x, y), c, fill=90, font=q, anchor='mm')
    im.paste(Image.new('RGB', im.size, ink), mask=halo.filter(ImageFilter.GaussianBlur(8))); d = ImageDraw.Draw(im)
    for x, y, c, q in put: d.text((x + 2, y + 3), c, fill=tuple(v // 4 for v in ground), font=q, anchor='mm'); d.text((x, y), c, fill=ink, font=q, anchor='mm')
    return im
