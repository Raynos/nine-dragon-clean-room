# A theatre of a thousand laughs (mission 19), computed: no recording, no model and nobody's voice goes into it.
#   uv run --with numpy python tools/sound/laugh.py out/
# Writes out/laughing.1.wav (a warm roar at a joke that goes over into chuckles) and .2.wav (it swells, and stops dead at 2.35 s; one goes on a moment too long),
# for `pack.mjs effects out/ picks-laugh`.
# Each of them laughs by himself: a breath, then ha-ha-ha at a pace, a height and with a mouth of his own, every "ha" lower and softer than the one before.
import os, sys
import numpy as np
from crowd import R, band, echo, write

rng = np.random.default_rng(19)
STOP = 2.35

def mouth(n, size, open_):
    "what throat and lips let through: three resonances, wide ones, for a laugh is loose"
    f = np.fft.rfftfreq(n, 1 / R); g = np.zeros(len(f))
    for at, wide, much in ((560 + 330 * open_, 130, 1), (1080 + 330 * open_, 170, .62), (2650, 260, .26), (3600, 400, .1)): g += much / np.sqrt(1 + ((f - at * size) / (wide * size)) ** 2)
    return g

def person(secs, start, end, woman, eager):
    "one of them, from start until about end"
    n = int(secs * R); tone = np.zeros(n); air = np.zeros(n); height = (rng.uniform(235, 390) if woman else rng.uniform(125, 225)) * (1 + .18 * eager); at = start; phase = rng.uniform(0, 1)
    while at < end:
        pace = rng.uniform(4.3, 5.9); many = int(rng.integers(4, 10)); top = height * rng.uniform(.92, 1.15)
        for k in range(many):
            if at >= end: break
            d = 1 / pace * rng.uniform(.93, 1.07); i = int(at * R); m = min(int(d * R), n - i)
            if m < 200: break
            t = np.arange(m) / R; loud = (1 - .55 * k / many) * rng.uniform(.8, 1) * min(1, .55 + .25 * k)
            f = top * (1.1 - .3 * k / many) * (1 + .1 * np.sin(np.pi * t / d)) * (1 + .012 * np.interp(t, np.linspace(0, d, 9), rng.standard_normal(9)))
            p = phase + np.cumsum(f) / R; phase = p[-1] % 1; saw = (1 - p % 1) ** 3 - .25
            voiced = np.clip((t - .045) / .018, 0, 1) * np.clip((d * .82 - t) / .05, 0, 1); breath = np.exp(-((t - .03) / .024) ** 2) + .22 * voiced
            tone[i : i + m] += saw * voiced * loud; air[i : i + m] += rng.standard_normal(m) * breath * loud * .11; at += d
        at += rng.uniform(.18, .42)
    x = np.fft.irfft(np.fft.rfft(band(tone, 90, 1500 + 900 * eager) * 1.6 + air) * mouth(n, 1.15 if woman else 1.0, rng.uniform(.2, 1)), n)
    return x / (np.sqrt((x ** 2).sum() / R) + 1e-9)

def hall(secs, people, when, swell):
    "the near rows each at a place of their own, those behind only as what the room makes of them"
    n = int(secs * R); near = np.zeros((n, 2)); far = np.zeros((n, 2))
    for k in range(people):
        # (eight or nine sit near: without them the many "ha"s run together, and it is surf)
        start, end, eager = when(); x = person(secs, start, end, rng.random() < .48, eager); away = rng.uniform(2.6, 4) if k % 21 == 0 else rng.uniform(.25, .8); side = rng.uniform(.06, .94); x = band(x, 150, 1500 + 2600 * min(1, away))
        for e, g in ((0, np.sqrt(1 - side)), (1, np.sqrt(side))): near[:, e] += x * g * away * .5; far[:, e] += x * g * max(.3, 1 - .5 * away)
    x = np.stack([near[:, e] + .55 * np.fft.irfft(np.fft.rfft(far[:, e], 2 * n) * np.fft.rfft(echo(1.6, 3000), 2 * n), 2 * n)[:n] for e in (0, 1)], 1)
    x *= np.interp(np.arange(n) / R, *zip(*swell))[:, None]; return x / np.abs(x).max()

def joke():
    def when():
        late = rng.random() < .22; s = rng.uniform(.5, 1.6) if late else .04 + rng.gamma(2, .09)
        return s, rng.uniform(2.2, 3.7) if late or rng.random() < .3 else rng.uniform(1.2, 2.3), rng.random() ** 2
    return hall(4, 170, when, ((0, .7), (.5, 1), (1.3, .95), (2.3, .5), (3.2, .3), (4, 0)))

def cut():
    x = hall(3.6, 190, lambda: (.02 + rng.gamma(1.6, .28), 9, .35 + .65 * rng.random()), ((0, .5), (.5, .62), (1.6, 1), (3.6, 1)))
    # (they all see it at once: the room's answer goes with them, or else it would not be heard as a stop)
    t = np.arange(len(x)) / R; x *= (np.clip((STOP + .06 - t) / .1, 0, 1) ** 1.5)[:, None]
    n = len(x); one = band(person(3.6, STOP + .1, STOP + .5, False, .1), 170, 2300); one /= np.abs(one).max(); wet = np.fft.irfft(np.fft.rfft(one, 2 * n) * np.fft.rfft(echo(1.3, 2600), 2 * n), 2 * n)[:n]; wet /= np.abs(wet).max()
    alone = (one * .6 + wet * .5) * .17; x[:, 0] += alone * .55; x[:, 1] += alone * .83
    return x * np.minimum(1, (3.6 - t) / .4)[:, None]

if __name__ == "__main__":
    for i, x in ((1, joke()), (2, cut())): write(os.path.join(sys.argv[1], f"laughing.{i}.wav"), np.tanh(1.5 * x / np.abs(x).max()) * .8)
