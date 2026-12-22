"""Makes the voices with open models. No recording of a real person ever goes in.

  python voices.py invent cast.json out/ --model <VoxCPM2 folder>    each new voice, from words alone (Apache 2.0)
  python voices.py speak  jobs.json out/ --model <Drama 3 folder>    every line, in those voices (Fish Audio
                                                                     Community licence: the game shows "Built with Fish Audio")

cast.json is tools/sound/cast.json. jobs.json comes from tools/sound/jobs.mjs.
A voice is invented once, as <voice>.wav, and that one recording speaks all the person's lines, so they sound
the same all game. Lines are <id>.<take>.wav. A file that is there already is kept, so a broken run goes on.
"""
import argparse
import json
import wave
from pathlib import Path

import mlx.core as mx
import numpy as np
from mlx_audio.tts.utils import load_model


def write(path, parts, rate):
    samples = np.clip(np.concatenate([np.asarray(p.audio, dtype=np.float32).reshape(-1) for p in parts]), -1, 1)
    path.parent.mkdir(parents=True, exist_ok=True)
    half = path.with_suffix('.part')
    with wave.open(str(half), 'wb') as out:
        out.setnchannels(1)
        out.setsampwidth(2)
        out.setframerate(rate)
        out.writeframes((samples * 32767).astype('<i2').tobytes())
    half.rename(path)
    print(f'{path.name} {len(samples) / rate:.2f} s', flush=True)


def main():
    args = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    args.add_argument('what', choices=['invent', 'speak'])
    args.add_argument('list', type=Path)
    args.add_argument('out', type=Path)
    args.add_argument('--model', type=Path, required=True)
    args = args.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    todo = json.loads(args.list.read_text())
    # (freed memory is given back: other work shares the machine)
    mx.set_cache_limit(2_000_000_000)
    model = None
    if args.what == 'invent':
        for name, voice in todo.items():
            path = args.out / f'{name}.wav'
            if path.exists():
                continue
            model = model or load_model(args.model)
            mx.random.seed(voice['seed'])
            write(path, list(model.generate(voice['say'], instruct=voice['design'], inference_timesteps=16)), model.sample_rate)
        return
    for job in todo:
        for take in range(1, job['takes'] + 1):
            path = args.out / f"{job['id']}.{take}.wav"
            if path.exists():
                continue
            model = model or load_model(args.model)
            mx.random.seed(job['seed'] * 100 + take)
            write(path, list(model.generate(job['text'], ref_audio=str(args.out / f"{job['voice']}.wav"),
                                            ref_text=job['say'], max_tokens=600)), model.sample_rate)


main()
