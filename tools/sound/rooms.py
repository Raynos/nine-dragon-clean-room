# Beds and one long clapping for the places of missions 2 to 6 (src/one/beds.ts).
#   uv run --with numpy python tools/sound/rooms.py out/ voice.wav voice.wav ...
# Writes out/<bed>/ (bed.wav, whole.wav, loop.json, for pack.mjs loop) and out/clapping.1.wav, .2.wav (for pack.mjs effects):
#   house      the audience of a small theatre, before the play: crowd.py's murmur out of invented voices, with coughs and wooden seats
#   behind     the same, heard through a wall
#   drips      drops in deep water in a big dark hall
#   switches   a hall full of transformers
#   clapping   eighty-eight people, for a long time
# Without voices it makes only the drips. But for the voices all of it is computed: no recording goes into it.
import json, os, sys
import numpy as np
from crowd import PAD, R, band, echo, murmur, read, round_, write

rng = np.random.default_rng(23)

def loop(to, name, x):
    "x goes round: a little of its end before it, a little of its beginning after it"
    x = x / np.abs(x).max() * 0.7; p = int(PAD * R); y = np.concatenate([x[-p:], x, x[:p]])
    for f in ("bed", "whole"): write(os.path.join(to, name, f"{f}.wav"), y)
    with open(os.path.join(to, name, "loop.json"), "w") as f: json.dump({"secs": len(x) / R, "pad": PAD}, f)

def add(x, y, at, side):
    i = (int(at * R) + np.arange(len(y))) % len(x); np.add.at(x[:, 0], i, y * np.sqrt(1 - side)); np.add.at(x[:, 1], i, y * np.sqrt(side))

def rings(x, ir, wet): return np.stack([x[:, e] + wet * round_(x[:, e], ir) for e in (0, 1)], 1)

def cough():
    "two or three short bursts out of a throat"
    y = np.zeros(int(1.1 * R)); deep = rng.uniform(0.85, 1.25)
    for k in range(int(rng.integers(2, 4))):
        n = int(rng.uniform(0.12, 0.2) * R); t = np.arange(n) / R; g = rng.standard_normal(n); throat = 0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 105 / deep * t * (1 - 0.8 * t)))
        b = band(g * throat, 330 / deep, 620 / deep) * 1.6 + band(g, 1000 / deep, 1700 / deep) * 0.8; b *= np.minimum(1, t / 0.006) * np.exp(-t / 0.055) * (1 if k == 0 else 0.7)
        i = int((k * rng.uniform(0.24, 0.32)) * R); y[i : i + n] += b[: len(y) - i]
    return y / np.abs(y).max()

def creak():
    "wood that sticks and slips, faster and slower"
    n = int(rng.uniform(0.25, 0.6) * R); t = np.arange(n) / R; pace = rng.uniform(45, 90) * (1 + 0.5 * np.sin(np.pi * t / t[-1])); slip = np.diff(np.floor(np.cumsum(pace) / R), prepend=0)
    y = np.zeros(n)
    for f, d in ((rng.uniform(420, 620), 0.012), (rng.uniform(900, 1300), 0.007), (rng.uniform(1700, 2300), 0.004)):
        k = np.arange(int(0.05 * R)) / R; y += np.convolve(slip * rng.uniform(0.6, 1, n), np.sin(2 * np.pi * f * k) * np.exp(-k / d))[:n]
    return y * np.sin(np.pi * t / t[-1]) / np.abs(y).max()

def house(voices, secs=30):
    p = int(PAD * R); x = murmur(voices, secs, 24)[p:-p]; x = np.stack([band(x[:, e], 140, 2600) for e in (0, 1)], 1); x /= np.sqrt((x ** 2).mean()); more = np.zeros_like(x)
    for at in (3.1, 9.4, 14.8, 22.3, 27.0): add(more, cough() * rng.uniform(1.4, 2.4), at + rng.uniform(-1, 1), rng.uniform(0.15, 0.85))
    for _ in range(14): add(more, creak() * rng.uniform(0.5, 1.2), rng.uniform(0, secs), rng.uniform(0.1, 0.9))
    return x + rings(more, echo(1.1, 3000), 0.9)

def drips(secs=32):
    "each drop is a tick and a small bubble that rises in tone, no two alike, or it is a tune; the hall answers for three seconds"
    x = np.zeros((secs * R, 2)); spots = [(rng.uniform(420, 1300), rng.uniform(0.1, 0.9), rng.uniform(0.25, 1)) for _ in range(7)]
    for f, side, near in spots:
        at, every = rng.uniform(0, 5), rng.uniform(3.4, 7.5)
        while at < secs:
            n = int(0.09 * R); t = np.arange(n) / R; g = f * rng.uniform(0.6, 1.6); y = np.sin(2 * np.pi * (g * t + 9 * g * t * t)) * np.exp(-t / 0.006) * np.minimum(1, t / 0.0015); y[: int(0.002 * R)] += rng.standard_normal(int(0.002 * R)) * 0.35
            add(x, y * near * rng.uniform(0.6, 1), at, side); at += every * rng.uniform(0.75, 1.3)
    air = band(rng.standard_normal(secs * R), 60, 260); f = np.fft.rfft(air); air = np.fft.irfft(f, len(air)); x = rings(x, echo(3.0, 2600), 1.5); return x + (air / np.abs(air).max() * 0.05)[:, None]

def switches(secs=24):
    n = secs * R; t = np.arange(n) / R; x = np.zeros((n, 2))
    for e, off in ((0, 0.0), (1, 1 / secs)):
        for f, g in ((50, 0.35), (100, 1), (200, 0.5), (300, 0.42), (400, 0.2), (500, 0.16), (700, 0.09), (900, 0.05), (1100, 0.03)): x[:, e] += g * np.sin(2 * np.pi * (f + (off if f % 200 else -off) * (1 + f // 300)) * t + rng.uniform(0, 6))
        x[:, e] *= 1 + 0.12 * np.sin(2 * np.pi * 3 / secs * t + e)
    for _ in range(9):
        k = int(rng.uniform(0.15, 0.5) * R); s = (rng.random(k) < 0.004) * rng.standard_normal(k); add(x, band(s, 1500, 7000) * 5 * np.sin(np.pi * np.arange(k) / k), rng.uniform(0, secs), rng.uniform(0.1, 0.9))
    for _ in range(4):
        k = np.arange(int(0.06 * R)) / R; add(x, (np.sin(2 * np.pi * 1450 * k) * np.exp(-k / 0.004) + np.sin(2 * np.pi * 240 * k) * np.exp(-k / 0.012)) * 1.3, rng.uniform(0, secs), rng.uniform(0.2, 0.8))
    return rings(x, echo(1.4, 2500), 0.35)

def clapping(secs=15, people=88):
    "everyone at a pace of their own; a few begin, all join, and they leave off one by one"
    n = secs * R; x = np.zeros((n, 2))
    for p in range(people):
        side, away, f = rng.uniform(0.1, 0.9), rng.uniform(0.35, 1), rng.uniform(850, 1900); at, end, every = 0.05 + rng.exponential(0.4), secs - 2 - rng.exponential(2.2), rng.uniform(0.2, 0.3)
        while at < end:
            k = int(0.03 * R); t = np.arange(k) / R; y = band(rng.standard_normal(k) * np.exp(-t / 0.0045), f * 0.6, f * 2.1) + 0.5 * np.sin(2 * np.pi * f * 0.75 * t) * np.exp(-t / 0.006)
            i = int(at * R); y = y / np.abs(y).max() * away * rng.uniform(0.55, 1) * min(1, (end - at) / 1.5 + 0.3); y = y[: n - i]; x[i : i + len(y), 0] += y * np.sqrt(1 - side); x[i : i + len(y), 1] += y * np.sqrt(side); at += every * rng.normal(1, 0.06)
    # (through the door: the high end stays inside)
    wet = echo(1.3, 3500); x = np.stack([x[:, e] + 0.9 * np.convolve(x[:, e], wet)[:n] for e in (0, 1)], 1); x = np.stack([band(x[:, e], 180, 3400) for e in (0, 1)], 1)
    x *= np.minimum(1, np.arange(n)[::-1] / (0.8 * R))[:, None]; return np.tanh(1.3 * x / np.abs(x).max()) * 0.8

if __name__ == "__main__":
    to, *files = sys.argv[1:]
    if not files: loop(to, "drips", drips()); sys.exit()
    h = house([read(f) for f in files])
    loop(to, "house", h); loop(to, "behind", np.stack([band(band(h[:, e], 90, 420), 60, 520) for e in (0, 1)], 1)); loop(to, "drips", drips()); loop(to, "switches", switches())
    for i in (1, 2): write(os.path.join(to, f"clapping.{i}.wav"), clapping())
