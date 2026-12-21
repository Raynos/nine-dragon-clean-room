"""Bake selected static and rigidly animated Foundry props. Needs Node and locked dev dependencies when reducing triangles.

uv run --with numpy==2.5.5 --with pillow==13.0.0 v2/tools/foundry/bake.py [name ...]
The game serves only the resulting compact meshes from main. Read the exact
pinned ZIP entry from Git, without unpacking or running an artist's scripts.
"""
from __future__ import annotations

import argparse
from collections import defaultdict
from hashlib import sha256
import gzip
from io import BytesIO
import json
from pathlib import Path
import struct
import subprocess
import zipfile

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
OUTPUT = HERE.parents[1] / "src/cityscape/foundry"
ROOT = "art/nine-dragon-catalogue/"
# Maps glTF component type to numpy dtype. GLB numeric data is little endian.
TYPES = {5120: "i1", 5121: "u1", 5122: "<i2", 5123: "<u2", 5125: "<u4", 5126: "<f4"}


def source(spec):
    path, *members = spec["member"].split("!")
    raw = subprocess.check_output(["git", "show", spec["ref"] + ":" + ROOT + path], cwd=HERE)
    for member in members:
        with zipfile.ZipFile(BytesIO(raw)) as bundle:
            raw = bundle.read(member)
    if sha256(raw).hexdigest() != spec["sha256"]:
        raise ValueError("Re-review the changed asset first")
    return raw


def transform(node):
    if "matrix" in node:
        return np.array(node["matrix"]).reshape(4, 4).T
    x, y, z, w = node.get("rotation", [0, 0, 0, 1])
    cross = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]])
    matrix = np.eye(4)
    matrix[:3, :3] = (np.eye(3) + 2 * (w * cross + cross @ cross)) * node.get("scale", 1)
    matrix[:3, 3] = node.get("translation", 0)
    return matrix


class Model:
    def __init__(self, raw):
        magic, version, size, n, kind = struct.unpack_from("<4sIII4s", raw)
        if (magic, version, size, kind) != (b"glTF", 2, len(raw), b"JSON"):
            raise ValueError("Expected glTF 2 binary")
        self.g = json.loads(raw[20:20+n])
        self.binary = memoryview(raw)[28+n:]
        self.tracks = []
        self.bindings = []
        if self.g.get("skins") or self.g.get("extensionsRequired"):
            raise ValueError("Expected uncompressed rigid props")

    def data(self, item):
        view = self.g["bufferViews"][item["bufferView"]]
        if view["buffer"] != 0 or "sparse" in item:
            raise ValueError("Expected an embedded, dense buffer")
        start = view.get("byteOffset", 0)
        return self.binary[start:start + view["byteLength"]]

    def attribute(self, index):
        acc = self.g["accessors"][index]
        dtype = np.dtype(TYPES[acc["componentType"]])
        width = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[acc["type"]]
        step = self.g["bufferViews"][acc["bufferView"]].get("byteStride", width * dtype.itemsize)
        result = np.ndarray((acc["count"], width), dtype=dtype, buffer=self.data(acc),
                            offset=acc.get("byteOffset", 0), strides=(step, dtype.itemsize))
        if acc.get("normalized"):
            result = np.maximum(-1, result / np.iinfo(dtype).max)
        return result

    def image(self, index):
        texture = self.g["textures"][index]
        item = self.g["images"][texture["source"]]
        return Image.open(BytesIO(self.data(item))).convert("RGB")

    def pieces(self, spec):
        g = self.g

        curves = {}
        if g.get("animations") or "loop" in spec:
            clip, = [a for a in g.get("animations", []) if a["name"] == spec.get("loop")]
            for channel in clip["channels"]:
                node = channel["target"]["node"]
                sampler = clip["samplers"][channel["sampler"]]
                if (channel["target"]["path"] != "rotation" or node in curves or
                        sampler.get("interpolation", "LINEAR") != "LINEAR"):
                    raise ValueError("Only one linear rotation track per pivot is supported")
                times = self.attribute(sampler["input"]).ravel()
                q = self.attribute(sampler["output"])
                if (q.shape != (len(times), 4) or len(times) < 2 or not np.isfinite(q).all() or
                        times[0] != 0 or times[-1] <= 0 or not np.all(np.diff(times) > 0) or
                        not np.allclose(times, np.linspace(0, times[-1], len(times)), atol=1e-5) or
                        not np.allclose(np.linalg.norm(q, axis=1), 1, atol=1e-5) or
                        abs(q[0] @ q[-1]) < .99999):
                    raise ValueError("Expected a continuous, evenly sampled loop")
                curves[node] = (float(times[-1]), q.astype(float).round(7).ravel().tolist())

        def visit(index, parent, part=0):
            node = g["nodes"][index]
            matrix = parent @ transform(node)
            angle = spec.get("rotateZ", {}).get(str(index))
            if angle:
                half = np.deg2rad(angle) * .5
                matrix = matrix @ transform({"rotation": [0, 0, np.sin(half), np.cos(half)]})
            if index in spec.get("excludeNodes", []):
                return
            if index in curves:
                if not np.allclose(matrix[:3, :3], np.eye(3)):
                    raise ValueError("Review non-translation rest pose on animated pivot")
                period, keys = curves.pop(index)
                self.tracks.append(dict(pivot=matrix[:3, 3], parent=part, period=period, keys=keys))
                part = len(self.tracks)
            if "mesh" in node:
                for p in g["meshes"][node["mesh"]]["primitives"]:
                    if p.get("mode", 4) != 4 or p.get("targets"):
                        raise ValueError("Expected a rigid triangle list")
                    m = p["material"]
                    if m in spec.get("omit", []):
                        continue
                    material = g["materials"][m]
                    if material.get("alphaMode", "OPAQUE") != "OPAQUE" and m not in spec.get("opaque", []):
                        raise ValueError(f"Review transparency for material {m}")
                    attrs = p["attributes"]
                    points = self.attribute(attrs["POSITION"])
                    normals = self.attribute(attrs["NORMAL"])
                    faces = (self.attribute(p["indices"]) if "indices" in p else np.arange(len(points))).reshape(-1, 3)
                    basis = matrix[:3, :3]
                    points = points @ basis.T + matrix[:3, 3]
                    normals = normals @ np.linalg.inv(basis)
                    normals /= np.maximum(np.linalg.norm(normals, axis=1, keepdims=True), 1e-8)
                    if "curl" in spec and material["name"].startswith("poster_"):
                        # Roll just one bottom corner around a diagonal axis.
                        # Arc length stays fixed, so the ink follows the paper.
                        axis = np.array([.6 * np.sign(spec["curl"]), -.8])
                        distance = points[:, :2] @ axis
                        length = np.maximum(0, distance - distance.max() + abs(spec["curl"]))
                        angle = length / .129
                        sn, cs = np.sin(angle), np.cos(angle)
                        points[:, :2] += np.outer(.129 * sn - length, axis)
                        points[:, 2] += .129 * (1 - cs)
                        plane = normals[:, :2] @ axis
                        normals[:, :2] += np.outer(plane * (cs - 1) - normals[:, 2] * sn, axis)
                        normals[:, 2] = plane * sn + normals[:, 2] * cs
                    if np.linalg.det(basis) < 0:
                        faces = faces[:, ::-1]
                    pbr = material["pbrMetallicRoughness"]
                    base = pbr.get("baseColorTexture")
                    uv = np.zeros((len(points), 2))
                    if base:
                        if base.get("extensions"):
                            raise ValueError("Unsupported texture transform")
                        uv = self.attribute(attrs["TEXCOORD_" + str(base.get("texCoord", 0))])
                    colour = np.tile(pbr.get("baseColorFactor", [1, 1, 1, 1])[:3], (len(points), 1)).astype(float)
                    if "COLOR_0" in attrs:
                        colour *= self.attribute(attrs["COLOR_0"])[:, :3]
                    colour *= spec.get("albedo", 1.0)
                    finish = np.tile([pbr.get("roughnessFactor", 1), pbr.get("metallicFactor", 1)], (len(points), 1)).astype(float)
                    if "metallicRoughnessTexture" in pbr:
                        mr = pbr["metallicRoughnessTexture"]
                        st = self.attribute(attrs["TEXCOORD_" + str(mr.get("texCoord", 0))])
                        image = self.image(mr["index"])
                        u, v = ((st % 1) * image.size).astype(int).T
                        finish *= np.asarray(image)[v, u, 1:] / 255
                    glow = max(material.get("emissiveFactor", [0]))
                    glow = spec.get("glow", {}).get(str(m), glow)
                    self.bindings.append(part)
                    yield m, points, normals, uv, colour, finish, glow, faces
            for child in node.get("children", []):
                yield from visit(child, matrix, part)

        for node in g["scenes"][g.get("scene", 0)]["nodes"]:
            yield from visit(node, np.eye(4))
        if curves:
            raise ValueError("A selected joint was skipped")


def reduce_detail(parts, fraction, faceted):
    # Preserve each original material's UVs. Run all pieces together through
    # the same pinned WASM implementation on every build host.
    raw = BytesIO()
    for material, xyz, normals, uv, tint, _, _, faces in parts:
        if faces.max() >= len(xyz) or faces.min() < 0:
            raise ValueError("Invalid prop index")
        raw.write(struct.pack("<III", len(xyz), len(faces), material))
        raw.write(xyz.astype("<f4").tobytes())
        raw.write(np.column_stack((normals, uv, tint)).astype("<f4").tobytes())
        raw.write(faces.astype("<u4").tobytes())
    result = BytesIO(subprocess.check_output(
        ["node", "reduce.mjs", str(fraction), *map(str, faceted)], cwd=HERE, input=raw.getvalue()))
    for m, xyz, normals, uv, tint, finish, glow, faces in parts:
        count, = struct.unpack("<I", result.read(4))
        if count < 3 or count % 3 or count > faces.size:
            raise ValueError("Bad triangle count after reduction")
        ids = np.frombuffer(result.read(4*count), dtype="<u4", count=count)
        keep, indices = np.unique(ids, return_inverse=True)
        yield (m, xyz[keep], normals[keep], uv[keep], tint[keep], finish[keep],
               glow, indices.reshape(-1, 3))


def atlas(model, parts, spec):
    # A decal stays a decal. For repeating tile/metal, include complete
    # periods in the patch so a triangle may still cross the wrap point.
    groups = defaultdict(list)
    for m, _, _, uv, *_ in parts:
        groups[m].append(uv)
    tiles, slots = [], {}
    for m, coords in groups.items():
        base = model.g["materials"][m]["pbrMetallicRoughness"].get("baseColorTexture")
        if not base:
            continue
        source = model.image(base["index"])
        arr = np.concatenate(coords)
        low, high = np.floor(arr.min(0)), np.ceil(arr.max(0))
        repeat = np.maximum(1, high - low).astype(int)
        edge = spec.get("sizes", {}).get(str(m), spec.get("detail", 112))
        tile_size = np.maximum(1, np.rint(np.array(source.size) * edge / max(repeat * source.size))).astype(int)
        stamp = source.resize(tuple(tile_size), Image.Resampling.LANCZOS)
        w, h = repeat * tile_size
        dst = Image.new("RGB", (w, h))
        for x in range(0, w, stamp.width):
            for y in range(0, h, stamp.height):
                dst.paste(stamp, (x, y))
        tiles.append((m, dst, low, repeat))

    # Pack padded rectangles in height order. A constant white patch is
    # reserved for untextured paint and vertex colour.
    pad = 5
    tiles.sort(key=lambda item: max(item[1].size), reverse=True)
    tiles.append((-1, Image.new("RGB", (16, 16), "white"), np.zeros(2), np.ones(2)))
    width = spec.get("width", 512)
    places = []
    for m, img, low, repeat in tiles:
        w, h = img.width + 2 * pad, img.height + 2 * pad
        candidates = [(0, 0)] + [(x+w0, y) for x, y, w0, _ in places] + [(x, y+h0) for x, y, _, h0 in places]
        options = [(y, x) for x, y in candidates if x+w <= width and all(
            x+w <= a or x >= a+c or y+h <= b or y >= b+d for a, b, c, d in places)]
        if not options:
            raise ValueError(f"Atlas too narrow for {m}")
        y, x = min(options)
        places.append((x, y, w, h))
        slots[m] = (np.array([x+pad, y+pad]), np.array(img.size), low, repeat)
    height = int(max(y+h for _, y, _, h in places) + 3) // 4 * 4
    if width * height > 1024 * 1024:
        raise ValueError("Revisit atlas sizes before adding a large texture")
    sheet = Image.new("RGB", (width, height), (72, 66, 52))
    for (_, img, _, _), (x, y, _, _) in zip(tiles, places):
        extended = np.pad(np.asarray(img), ((pad, pad), (pad, pad), (0, 0)), mode="edge")
        sheet.paste(Image.fromarray(extended), (x, y))
    out = BytesIO()
    sheet.save(out, "WEBP", quality=spec.get("quality", 88), method=6)

    def place(m, uv):
        if m not in slots:
            m, uv = -1, np.full_like(uv, .5)
        pos, size, low, repeat = slots[m]
        return (pos + (uv - low) / repeat * size) / [width, height]

    return place, out.getvalue(), sheet.size


def bake(spec):
    raw = source(spec)
    model = Model(raw)
    parts = list(model.pieces(spec))
    if spin := spec.get("rotor"):
        # Some exports combine a stationary guard and a distinct impeller
        # material in one node. Keep the guard still. Express the rotation
        # using the same rigid joint format as an authored clip.
        if model.tracks or spin["period"] <= 0:
            raise ValueError("Expected one stationary base and a free rotor")
        pivot = np.array(spin["pivot"], dtype=float)
        turn = np.linspace(0, np.pi, 5)
        zeros = np.zeros_like(turn)
        keys = np.column_stack((zeros, zeros, np.sin(turn), np.cos(turn)))
        parts.sort(key=lambda p: p[0] == spin["material"])
        model.bindings = [int(p[0] == spin["material"]) for p in parts]
        model.tracks.append(dict(parent=0, pivot=pivot, period=spin["period"],
                                 keys=keys.round(7).ravel().tolist()))
    if "retain" in spec:
        parts = list(reduce_detail(parts, spec["retain"], spec.get("faceted", [])))
    place, image, dimensions = atlas(model, parts, spec)
    points, normals, coords, paint, surfaces, indices = [], [], [], [], [], []
    count = 0
    for m, pos, n, uv, colour, finish, glow, faces in parts:
        if faces.max() >= len(pos):
            raise ValueError("Index outside primitive")
        indices.append(faces.astype(np.int64) + count)
        count += len(pos)
        points.append(pos)
        normals.append(n)
        coords.append(place(m, uv))
        paint.append(np.column_stack((np.sqrt(np.clip(colour, 0, 1)), np.full(len(pos), glow / 4))))
        surfaces.append(finish)
    pos = np.concatenate(points)
    lo, hi = pos.min(0), pos.max(0)
    size = hi - lo
    # The anchor is the middle of the footprint, on its lowest supporting point.
    minimum = np.array([-size[0] / 2, 0, -size[2] / 2])
    vertices = np.column_stack(((pos-lo) / np.maximum(size, 1e-9), np.concatenate(coords),
                                np.concatenate(normals), np.concatenate(paint), np.concatenate(surfaces)))
    if not np.isfinite(vertices).all():
        raise ValueError("Nonfinite vertex")
    # Little-endian SoA. Keep 16-bit positions and artwork UVs. Dropping split
    # tangents and welding identical vertices also reduces CPU/GPU residency.
    wide = np.rint(np.clip(vertices[:, :5], 0, 1) * 65535).astype("<u2")
    normal = np.rint(np.clip(vertices[:, 5:8], -1, 1) * 127).astype("i1")
    tint = np.rint(np.clip(vertices[:, 8:], 0, 1) * 255).astype("u1")
    keys = np.column_stack((wide.view("u1"), normal.view("u1"), tint))
    _, first, inverse = np.unique(keys, axis=0, return_index=True, return_inverse=True)
    order = first.argsort()
    first = first[order]
    n = len(first)
    if n > 65535:
        raise ValueError("Choose a lighter tier or split a genuinely moving piece")
    faces = order.argsort()[inverse.ravel()[np.concatenate(indices)]]
    valid = (faces[:, 0] != faces[:, 1]) & (faces[:, 1] != faces[:, 2]) & (faces[:, 2] != faces[:, 0])
    ix = faces[valid].ravel()
    # Each joint covers one contiguous draw from the shared index. Store
    # the pivot in the same normalized, floor-relative space as its mesh.
    motion = b""
    if model.tracks:
        if model.bindings != sorted(model.bindings) or set(model.bindings) != set(range(1+len(model.tracks))):
            raise ValueError("Animated meshes need one fixed base and contiguous joint ranges")
        ends = np.cumsum([len(a) for a in indices])
        offsets = np.cumsum(valid) * 3
        for k, track in enumerate(model.tracks, 1):
            track["start"] = int(offsets[ends[model.bindings.index(k)-1]-1])
            track["pivot"] = (track["pivot"]-lo+minimum).round(7).tolist()
        motion = json.dumps(model.tracks, separators=(",", ":"), allow_nan=False).encode()
    payload = struct.pack("<4sII6fI", b"NDP2" if motion else b"NDP1", n, len(ix), *minimum, *size, len(image))
    payload += wide[first, :3].tobytes() + wide[first, 3:].tobytes()
    payload += normal[first].tobytes() + tint[first, :4].tobytes() + tint[first, 4:].tobytes()
    payload += np.diff(ix, prepend=0).astype("<u2").tobytes()
    payload += image + motion
    result = gzip.compress(payload, compresslevel=9, mtime=0)
    print(f"{len(raw):,} -> {len(result):,} B, {n} vertices, {len(ix)//3} tris, {dimensions}, {size.round(3)}")
    return result


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("names", nargs="*")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    OUTPUT.mkdir(exist_ok=True, parents=True)
    specs = json.loads((HERE / "selection.json").read_text())
    for key in args.names or specs:
        print(key, end="  ")
        data = bake(specs[key])
        path = OUTPUT / (key + ".ndp")
        if args.check:
            if gzip.decompress(path.read_bytes()) != gzip.decompress(data):
                raise ValueError(f"Stale output for {key}")
        else:
            path.write_bytes(data)


if __name__ == "__main__":
    main()
