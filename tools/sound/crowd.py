# What many people make together, for the first mission: a hall in which everybody talks, and forty men who set one foot down.
#   uv run --with numpy python tools/sound/crowd.py out/ voice.wav voice.wav ...
# Writes out/market/ (30 s that go round, for pack.mjs loop) out of the voices given, and out/boots.1.wav to boots.4.wav (for pack.mjs effects).
# The murmur: thirty people, each at a place of their own, each saying one thing after another, at their own height and pace, through the echo of a
# hall. So many at once that no word can be made out. The boots are computed: no recording goes into them.
import json, os, subprocess, sys, wave
import numpy as np

R, PAD = 48000, 0.25
rng = np.random.default_rng(11)

def read(path):
    b = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(R), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(b, np.float32).astype(float)
    # (what is silent before and after goes)
    loud = np.where(np.abs(x) > 0.02 * np.abs(x).max())[0]; x = x[loud[0] : loud[-1]]
    return x / np.sqrt(np.mean(x ** 2))

def write(path, x):
    os.makedirs(os.path.dirname(path), exist_ok=True); x = x if x.ndim == 2 else x[:, None]
    with wave.open(path, "wb") as w:
        w.setnchannels(x.shape[1]); w.setsampwidth(2); w.setframerate(R); w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())

def band(x, lo, hi):
    "everything under lo and over hi softly away"
    f = np.fft.rfftfreq(len(x), 1 / R); return np.fft.irfft(np.fft.rfft(x) * (1 / np.sqrt(1 + (lo / np.maximum(f, 1)) ** 4)) * (1 / np.sqrt(1 + (f / hi) ** 4)), len(x))

def echo(secs, low):
    n = int(secs * R); e = band(rng.standard_normal(n), 120, low) * np.exp(-6.5 * np.arange(n) / n); e[: int(0.012 * R)] *= 0.2; return e / np.sqrt((e ** 2).sum())

def round_(x, ir):
    "the echo of a loop goes round with it"
    n = len(x); return np.fft.irfft(np.fft.rfft(x) * np.fft.rfft(np.pad(ir, (0, n - len(ir)))), n)

def murmur(voices, secs=30, people=30):
    n = secs * R; near = np.zeros((n, 2)); far = np.zeros(n)
    for p in range(people):
        # one voice is several people, each a little higher or lower than the next
        mine = [voices[i] for i in rng.permutation(len(voices))[:6]]; speed = rng.uniform(0.86, 1.16); at = rng.uniform(0, secs); line = np.zeros(n); said = 0.0; k = 0
        while said < secs - 1.5:
            x = mine[k % len(mine)]; k += 1; x = np.interp(np.arange(0, len(x) - 1, speed), np.arange(len(x)), x); x = x[: int(min(len(x), (secs - said) * R))]
            fade = np.minimum(1, np.minimum(np.arange(len(x)), np.arange(len(x))[::-1]) / (0.02 * R)); np.add.at(line, (int((at + said) * R) + np.arange(len(x))) % n, x * fade)
            said += len(x) / R + rng.exponential(0.9)
        away = rng.uniform(0.25, 1); line = band(line, 170, 1300 + 2600 * away); side = rng.uniform(0.12, 0.88)
        near += np.stack([line * np.sqrt(1 - side), line * np.sqrt(side)], 1) * away * 0.6; far += line * (1.1 - 0.5 * away)
    x = np.stack([near[:, e] + 0.95 * round_(far, echo(1.7, 3200)) for e in (0, 1)], 1)
    x = x / np.abs(x).max() * 0.7; p = int(PAD * R); return np.concatenate([x[-p:], x, x[:p]])

def step(men=40):
    "forty heels on wet stone within a twelfth of a second, in a stairwell"
    n = int(1.1 * R); x = np.zeros(n)
    for m in range(men):
        i = int(max(0, rng.normal(0.045, 0.016)) * R); t = np.arange(int(0.16 * R)) / R; back = m // 3; g = 1 / (1 + 0.22 * back)
        thump = np.sin(2 * np.pi * (rng.uniform(62, 95) * t + 1.1 * (1 - np.exp(-t / 0.02)))) * np.exp(-t / 0.035)
        heel = np.diff(rng.standard_normal(len(t) + 1)) * np.exp(-t / 0.004) * 0.5; grit = band(rng.standard_normal(len(t)), 900, 3800) * np.exp(-((t - 0.03) / 0.022) ** 2) * 0.5
        y = g * rng.uniform(0.7, 1) * (thump + heel + grit); x[i : i + len(y)] += y[: n - i]
    ir = echo(0.85, 2400); w = np.convolve(x[: int(0.3 * R)], ir)[:n]; w = np.pad(w, (0, n - len(w)))
    x = x + 0.8 * w * np.sqrt((x ** 2).sum() / (w ** 2).sum()); x *= np.minimum(1, np.arange(n)[::-1] / (0.1 * R)); return np.tanh(1.6 * x / np.abs(x).max()) * 0.8

if __name__ == "__main__":
    to, *files = sys.argv[1:]
    for i in range(1, 5): write(os.path.join(to, f"boots.{i}.wav"), step())
    x = murmur([read(f) for f in files])
    for name in ("talk", "whole"): write(os.path.join(to, "market", f"{name}.wav"), x)
    with open(os.path.join(to, "market", "loop.json"), "w") as f: json.dump({"secs": 30, "pad": PAD}, f)
