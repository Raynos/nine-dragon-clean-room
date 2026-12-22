# The Red Door's second fall as one hears it from across the valley (mission 6, C8, shots 6 and 7), out of the recording the picture plays.
#   <python with numpy> tools/sound/house_falls.py out/house-falls.1.wav
# Every crack and thump stands where src/fall/red-door/second-fall.bin says that a block gives way or a piece lands: change the recording, run this again.
# Then small, in stereo, its levels as they are: audio.mjs, write(from, to, 'anull', { kbps: 96, channels: 2 }).
# Begins 0.8 s before the cut (gallery.ts, begin()). Computed, but for the drips and the far voices at its end: those are the game's own loops.
import base64, gzip, json, os, sys
import numpy as np
from crowd import R, band, read, write

HOME = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."); LEAD, SECS = 0.8, 14.6
rng = np.random.default_rng(618); N = int(SECS * R); T = np.arange(N) / R - LEAD
EYE, AIM, TURN = (-50, -59.8), (-2, -7), np.radians(132.8125)  # the lens and the house: gallery.ts

def side(x, z):
    "0 left to 1 right, as the gallery sees that place (the city's metres)"
    at = lambda u, v: np.array([172.6662 + u * np.cos(TURN) + v * np.sin(TURN), 38.8649 - u * np.sin(TURN) + v * np.cos(TURN)])
    e = at(*EYE); d = at(*AIM) - e; w = np.array([x, z]) - e; return float(np.clip(0.5 + 0.8 * (d[0] * w[1] - d[1] * w[0]) / (np.hypot(*d) * np.hypot(*w)), 0.12, 0.88))

def put(x, y, t, pan=0.5, gain=1.0):
    i = int((t + LEAD) * R); y = y[: max(0, N - i)] * gain
    if i < 0 or not len(y): return
    x[i : i + len(y), 0] += y * np.sqrt(1 - pan); x[i : i + len(y), 1] += y * np.sqrt(pan)

def noise(secs, lo, hi): return band(rng.standard_normal(int(secs * R)), lo, hi)
def unit(x): return x / max(1e-9, np.abs(x).max())

def recording():
    b = json.loads(gzip.open(os.path.join(HOME, "src/fall/red-door/second-fall.bin")).read())["take"]; rows = np.frombuffer(base64.b64decode(b["rows"]), "<i2").reshape(-1, 7) / 100; mid = b["middle"]; tons = {}; gives = []; lands = []
    for e in b["said"]:
        if e[1] == "come": tons[e[2]] = sum(8 * p[4] * p[5] * p[6] for p in e[5]) * 2400
        elif e[1] == "gone": gives.append((e[0] / 60 - LEAD, len(e[3])))
    for id_, a, n, born in b["tracks"]:
        y = rows[a : a + n]; v = np.diff(y[:, 1]) * 15
        for i in range(1, len(v)):
            if v[i - 1] < -4 and v[i] > v[i - 1] * 0.45: lands.append(((born // 4 + i) * 4 / 60 - LEAD, tons[id_] * v[i - 1] ** 2 / 2, side(y[i, 0] + mid[0], y[i, 2] + mid[2])))
    return sorted(gives), sorted(lands)

def crack(size):
    "reinforced concrete lets go: a snap, a few more behind it, and the hall of the house under it"
    y = np.zeros(int(1.1 * R)); t = np.arange(len(y)) / R
    for k in range(3 + int(5 * size)):
        i = 0 if k == 0 else int(rng.exponential(0.07) * R); m = int(0.05 * R)
        if i + m < len(y): y[i : i + m] += noise(0.05, 500, 5200)[:m] * np.exp(-np.arange(m) / (0.0035 * R)) * (1 if k == 0 else rng.uniform(0.2, 0.6))
    return unit(y) + 0.55 * size * np.sin(2 * np.pi * (58 * t + 1.4 * (1 - np.exp(-t / 0.03)))) * np.exp(-t / 0.13)

def thump(e):
    "`e`: 0 a balcony, 1 a storey at once"
    secs = 0.5 + 1.9 * e; t = np.arange(int(secs * R)) / R; f = 74 - 38 * e
    low = np.sin(2 * np.pi * (f * t + (1.5 + 2 * e) * (1 - np.exp(-t / 0.035)))) * np.exp(-t / (0.08 + 0.34 * e)); body = unit(noise(secs, 70, 900 - 350 * e)) * np.exp(-t / (0.05 + 0.2 * e)); grit = unit(noise(secs, 900, 4200)) * np.exp(-t / (0.03 + 0.1 * e)) * 0.35
    return (low + 0.75 * body + grit) * np.minimum(1, t / 0.003)

def pane():
    "one window breaks: many small rings, no two of a height"
    t = np.arange(int(0.7 * R)) / R; y = np.zeros(len(t))
    for _ in range(26): i = int(min(0.5, rng.exponential(0.11)) * R); s = t[: len(t) - i]; y[i:] += rng.uniform(0.2, 1) * np.sin(2 * np.pi * rng.uniform(2300, 8200) * s + rng.uniform(0, 6)) * np.exp(-s / rng.uniform(0.006, 0.05))
    return band(unit(y), 1500, 7000)

def main(to):
    gives, lands = recording(); x = np.zeros((N, 2)); biggest = max(e for _, e, _ in lands)
    for k, t in enumerate((-0.78, -0.4, 0.0, 0.4, 0.8)): put(x, crack(0.35 + 0.12 * k), t, 0.5 + 0.09 * (-1) ** k, 3.6 - 0.2 * k)
    last = 0.8
    for t, n in gives:  # (what gives way within a fifth of a second is one crack)
        if t > last + 0.2: last = t; put(x, crack(min(1, 0.4 + n / 90)), t, rng.uniform(0.35, 0.65), 0.75)
    # the roll: as strong as what falls and lands about that time, and it never quite follows it
    power = np.zeros(N)
    for t, e, _ in lands: i = int((t + LEAD) * R); power[min(N - 1, i)] += e
    k = np.arange(int(-1.6 * R), int(3 * R)) / R; bell = np.where(k < 0, np.exp(-((k / 0.55) ** 2)), np.exp(-k / 0.6)); size = N + len(k); p = np.fft.irfft(np.fft.rfft(power, size) * np.fft.rfft(bell, size), size)[int(1.6 * R) :][:N]
    swell = (np.maximum(0, p) / p.max()) ** 0.5 * 0.85 + 0.4 * np.clip((T - 0.2) / 2.4, 0, 1) ** 1.5 * np.exp(-np.maximum(0, T - 4.6) / 0.9)
    slow = np.clip(1 + 0.5 * unit(noise(SECS, 0.7, 5)), 0.2, 2)
    for lo, hi, g in ((24, 90, 1.0), (80, 420, 0.5), (380, 2200, 0.16)):
        a = unit(noise(SECS, lo, hi)); b = unit(noise(SECS, lo, hi)); x[:, 0] += (0.8 * a + 0.4 * b) * swell * slow * g; x[:, 1] += (0.4 * a + 0.8 * b) * swell * slow * g
    for t, e, s in lands: k = (e / biggest) ** 0.3; put(x, thump(k), t, s, (0.1 + 1.1 * k ** 1.6) * min(1, 0.45 + max(0, t - 1.2) / 3.5))
    # glass: with the first floor that folds, and again as the front comes down
    for t in np.concatenate([rng.normal(1.6, 0.35, 9), rng.normal(3.3, 0.7, 13)]): put(x, pane(), float(t), rng.uniform(0.3, 0.7), rng.uniform(0.03, 0.1))
    # what trickles after it, and the dust that comes down
    for t in 5.5 + rng.exponential(1.7, 90): put(x, unit(noise(0.05, 700, 3800)) * np.exp(-np.arange(int(0.05 * R)) / (0.006 * R)), float(t), rng.uniform(0.25, 0.75), rng.uniform(0.01, 0.07) * np.exp(-max(0, t - 6) / 3))
    # the valley answers: the far wall after 0.42 s, and then all of it for three seconds, darker each time
    tail = band(rng.standard_normal((int(3.2 * R))), 40, 750) * np.exp(-np.arange(int(3.2 * R)) / (0.75 * R)); tail[: int(0.1 * R)] = 0; tail /= np.sqrt((tail ** 2).sum()); L = N + len(tail); wet = np.stack([np.fft.irfft(np.fft.rfft(x[:, e], L) * np.fft.rfft(np.roll(tail, 900 * e), L), L)[:N] for e in (0, 1)], 1)
    back = np.zeros_like(x); d = int(0.42 * R); back[d:] = np.stack([band(x[:, 1 - e], 40, 1100) for e in (0, 1)], 1)[:-d]; x += 0.5 * wet + 0.2 * back
    x = np.stack([band(x[:, e], 26, 6500) for e in (0, 1)], 1)  # (71 m of air)
    x = np.tanh(1.5 * x / np.abs(x).max()) / np.tanh(1.5) * 0.6 * np.exp(-np.maximum(0, T - 7.2) / 1.5)[:, None]
    # quiet: dust, water out of a torn pipe, and people a long way off, none of them near enough to be understood
    loops = os.path.join(HOME, "src/sound/files/loops"); come = np.clip((T - 6.5) / 3.5, 0, 1) ** 2; fine = noise(SECS, 1200, 5200)
    for name, f0, lo, hi, g in (("one-drips.bed.m4a", 3, 300, 5000, 0.0075), ("one-market.talk.m4a", 6, 220, 720, 0.0055)):
        y = read(os.path.join(loops, name))[f0 * R : f0 * R + N]; y = band(y, lo, hi); y /= np.sqrt((y ** 2).mean()); x += (y * come * g)[:, None]
    x += (fine / np.sqrt((fine ** 2).mean()) * np.clip((T - 3) / 4, 0, 1) * np.exp(-np.maximum(0, T - 7) / 3) * 0.011)[:, None]
    x *= np.minimum(1, (N - np.arange(N)) / (1.2 * R))[:, None]; write(to, x)

if __name__ == "__main__": main(sys.argv[1])
