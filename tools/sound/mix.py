"""Mixes body and world sounds from a few recordings each, as tools/sound/body.json has them, at levels that fit one another.

    python tools/sound/mix.py <folder of recordings> <out folder> [names ...]
    node tools/sound/pack.mjs mixed <out folder>          writes them small, into src/sound/files/effects/

A take is {"level": dB, "of": [layer, ...]}. `level`: how loud its loudest 5 ms are. A layer is a file with, if it needs them:
  from, to    the part of it, seconds                at      when it starts, seconds
  gain        dB beside the first layer              pitch   1.1 is a tenth higher, and so much shorter
  low, high   nothing under, nothing over, Hz        fade    seconds at its end
  turn        true: backwards
"""
import json
import sys
from pathlib import Path

import numpy as np
import soundfile
from scipy.signal import butter, resample_poly, sosfiltfilt

RATE = 48000


def top(x: np.ndarray) -> float:
    n = RATE // 200
    e = [np.sqrt((x[i:i + n] ** 2).mean()) for i in range(0, max(1, len(x) - n), n)]
    return max(max(e), 1e-9)


def layer(root: Path, l: dict) -> np.ndarray:
    x, rate = soundfile.read(root / l["file"], always_2d=True)
    x = x.mean(1)
    x = x[int(l.get("from", 0) * rate):int(l["to"] * rate) if "to" in l else None]
    x = resample_poly(x, RATE, int(rate * l.get("pitch", 1)))
    if l.get("turn"):
        x = x[::-1]
    for key, kind in (("low", "highpass"), ("high", "lowpass")):
        if key in l:
            x = sosfiltfilt(butter(2, l[key], kind, fs=RATE, output="sos"), x)
    a, z = min(len(x), int(.002 * RATE)), min(len(x), int(l.get("fade", .03) * RATE))
    x[:a] *= np.linspace(0, 1, a)
    x[-z:] *= np.linspace(1, 0, z) ** 1.5
    return np.concatenate([np.zeros(int(l.get("at", 0) * RATE)), x / top(x) * 10 ** (l.get("gain", 0) / 20)])


def main() -> None:
    root, out, names = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3:]
    out.mkdir(parents=True, exist_ok=True)
    for name, takes in json.loads((Path(__file__).parent / "body.json").read_text())["sounds"].items():
        if names and name not in names:
            continue
        for i, take in enumerate(takes, 1):
            parts = [layer(root, l) for l in take["of"]]
            x = np.zeros(max(map(len, parts)))
            for p in parts:
                x[:len(p)] += p
            x *= 10 ** (take["level"] / 20) / top(x)
            # (a peak over the top is rounded, not cut)
            over = np.abs(x) > .7
            x[over] = np.sign(x[over]) * (.7 + .25 * np.tanh((np.abs(x[over]) - .7) / .25))
            soundfile.write(out / f"{name}.{i}.wav", x, RATE, subtype="PCM_16")
            print(f"{name}.{i}", f"{len(x) / RATE:.2f} s", f"peak {20 * np.log10(np.abs(x).max()):.1f} dB")


main()
