"""Makes takes of a piece of music with MiniMax Music 3, on this machine. The game must show "MiniMax-Music3".

  python tools/sound/music.py tools/sound/score.json out/ [piece ...]

score.json: { "<piece>": { "caption": "...", "lyrics": "[Intro]...", "seconds": 100, "seeds": [1, 2, 3] } }

The model ignores the key it is asked for, misses about half the speeds and often stops early, so every piece
needs several takes. tools/sound/measure.mjs says which are whole. Takes are <piece>.<seed>.wav; one that is
there already is kept.
"""
import json
import os
import sys
import time
from pathlib import Path

import mlx.core as mx
from mlx_audio.audio_io import write
from mlx_audio.music.utils import load_model

TOOLS = Path(os.environ.get('NINE_DRAGON_TOOLS', Path.home() / '.cache/nine-dragon-tools'))


def main():
    score, out, only = json.loads(Path(sys.argv[1]).read_text()), Path(sys.argv[2]), sys.argv[3:]
    out.mkdir(parents=True, exist_ok=True)
    # (freed memory is given back: other helpers share the machine)
    mx.set_cache_limit(2_000_000_000)
    model = None
    for name, piece in score.items():
        if 'caption' not in piece or (only and name not in only):
            continue
        for seed in piece['seeds']:
            path = out / f'{name}.{seed}.wav'
            if path.exists():
                continue
            model = model or load_model(str(TOOLS / 'models/MiniMax-Music3-mxfp8'))
            began = time.time()
            parts = list(model.generate(piece['caption'], lyrics=piece['lyrics'], duration=piece['seconds'], seed=seed))
            audio = parts[0].audio if len(parts) == 1 else mx.concatenate([p.audio for p in parts], axis=0)
            write(path, audio, parts[0].sample_rate)
            print(path.name, f'made in {time.time() - began:.0f} s', flush=True)


main()
