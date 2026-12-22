# One violin alone, computed: a bowed string (a saw whose overtones the bow and the wooden body shape), its bow's own noise, and a large empty
# space behind it. No recording and no model goes into it.
#   uv run --with numpy python tools/sound/violin.py out/      out/violin/ (50 s, a slow phrase in D minor) and out/note/ (12 s, one note), for pack.mjs loop
# Both go round: what still rings at the end rings on at the start.
import json, os, sys, wave
import numpy as np

R = 48000
PAD = 0.25
rng = np.random.default_rng(3)
# the body: where the wood helps (Hz, how wide, how much)
BODY = [(275, 40, 1.0), (460, 60, 1.3), (550, 70, 1.0), (980, 200, 0.7), (1500, 350, 0.5), (2500, 600, 1.1), (3300, 900, 0.7)]

def slow(n, hz):
    "a wandering line, -1 to 1 or so, that turns about so many times a second"
    k = max(4, int(n / R * hz) + 3)
    return np.interp(np.linspace(0, k - 1, n), np.arange(k), rng.standard_normal(k))

def note(midi, secs, loud, frm=None, press=0.0):
    n = int(secs * R); t = np.arange(n) / R
    f0 = 440 * 2 ** ((midi - 69) / 12)
    f = np.full(n, f0)
    if frm is not None:  # slides into it
        k = np.clip(t / 0.22, 0, 1); k = k * k * (3 - 2 * k); f *= 2 ** ((frm - midi) / 12 * (1 - k))
    vib = np.clip((t - 1.1) / 1.6, 0, 1) * np.clip((secs - t) / 0.8, 0, 1) * (0.0028 + 0.0012 * slow(n, 0.7))
    f *= 1 + vib * np.sin(2 * np.pi * (5.1 * t + 0.25 * slow(n, 0.6))) + 0.0011 * slow(n, 6)
    ph = 2 * np.pi * np.cumsum(f) / R
    bow = np.clip(t / 0.42, 0, 1) ** 1.4 * np.clip((secs - t) / 0.7, 0, 1) ** 1.2 * (0.86 + 0.14 * np.sin(np.pi * np.clip(t / secs, 0, 1))) * (1 + 0.07 * slow(n, 3.5))
    out = np.zeros(n)
    for h in range(1, int(11000 / f0) + 1):
        hz = h * f0
        body = 0.25 + sum(a * np.exp(-0.5 * ((hz - c) / w) ** 2) for c, w, a in BODY)
        # (a harder bow is a brighter one, and every overtone breathes by itself)
        a = body / h ** (1.15 - 0.25 * press) * np.exp(-hz / (5200 + 2500 * press)) * np.maximum(bow, 0) ** (1 + 0.05 * h) * (1 + 0.12 * slow(n, 4))
        out += a * np.sin(h * ph + rng.uniform(0, 0.4))
    hiss = np.convolve(rng.standard_normal(n), np.hanning(9) * np.cos(np.arange(9) * 1.1), "same")
    grip = 0.5 + 0.5 * np.maximum(0, np.sin(ph)) ** 6
    out += 0.028 * hiss * grip * bow * (1 + 1.5 * np.exp(-t / 0.12))
    return out * loud

def space(x, secs=3.6, wet=0.5):
    "a large empty place, going round with the loop"
    n = len(x); m = int(secs * R); out = []
    for _ in range(2):
        ir = rng.standard_normal(m) * np.exp(-6.2 * np.arange(m) / m); ir = np.convolve(ir, np.hanning(24) / 12, "same"); ir[: int(0.028 * R)] = 0
        ir = np.pad(ir / np.sqrt((ir ** 2).sum()), (0, max(0, n - m)))[:n]
        out.append(x + wet * np.fft.irfft(np.fft.rfft(x) * np.fft.rfft(ir), n))
    return np.stack(out, 1)

def laid(notes, secs):
    x = np.zeros(int(secs * R))
    for at, *what in notes:
        y = note(*what); np.add.at(x, (int(at * R) + np.arange(len(y))) % len(x), y)
    return x

def write(folder, x):
    os.makedirs(folder, exist_ok=True)
    p = int(PAD * R); secs = len(x) / R; x = x / np.abs(x).max() * 0.6; x = np.concatenate([x[-p:], x, x[:p]])
    for name in ("bow", "whole"):
        with wave.open(os.path.join(folder, f"{name}.wav"), "wb") as w:
            w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((x * 32767).astype("<i2").tobytes())
    with open(os.path.join(folder, "loop.json"), "w") as f: json.dump({"secs": secs, "pad": PAD}, f)

if __name__ == "__main__":
    to = sys.argv[1]
    # low, and long silences: D, A, the half step over it, down again; once an octave up
    phrase = [(0.6, 62, 6.0, 0.8), (7.4, 69, 4.4, 0.75), (11.5, 70, 1.9, 0.85, 69), (13.1, 69, 5.4, 0.7, 70), (21.0, 65, 2.8, 0.75), (23.5, 64, 2.6, 0.8, 65), (25.8, 62, 6.2, 0.7, 64),
              (34.6, 74, 5.2, 0.6), (39.5, 73, 2.0, 0.7, 74), (41.2, 69, 6.0, 0.6, 73)]
    write(os.path.join(to, "violin"), space(laid(phrase, 50)))
    # one note that does not end: two bows, each beginning under the other
    write(os.path.join(to, "note"), space(laid([(0, 81, 8.2, 0.7, None, 0.5), (6, 81, 8.2, 0.7, None, 0.8)], 12), 3.0, 0.35))
