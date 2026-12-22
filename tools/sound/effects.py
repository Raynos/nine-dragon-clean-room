"""Makes sound effects from words with MOSS-SoundEffect v2 (Apache 2.0), on this machine.

  python tools/sound/effects.py tools/sound/effects.json out/ [name ...]

effects.json: { "<name>": { "say": "...", "seconds": 4, "takes": 2, "room": 10 } }
It needs ftfy and wcwidth beside the audio tools: put them in a folder and name it in PYTHONPATH.
`room` is how many seconds the model works in: it costs as much for one second as for all of it. Its own is 30.
Takes are <name>.<take>.wav, one channel, 48 kHz. One that is there already is kept.
"""
import json
import os
import sys
import time
from pathlib import Path

TOOLS = Path(os.environ.get('NINE_DRAGON_TOOLS', Path.home() / '.cache/nine-dragon-tools'))
sys.path.insert(0, str(TOOLS / 'src/moss-soundeffect-mlx'))

import mlx.core as mx
import numpy as np
import soundfile
from moss_sfx_mlx.pipeline_mlx import MossSoundEffectPipeline


def main():
    wanted, out, only = json.loads(Path(sys.argv[1]).read_text()), Path(sys.argv[2]), sys.argv[3:]
    out.mkdir(parents=True, exist_ok=True)
    mx.set_cache_limit(2_000_000_000)
    pipe = None
    for name, sound in wanted.items():
        if only and not any(name.startswith(o) for o in only):
            continue
        for take in range(1, sound.get('takes', 2) + 1):
            path = out / f'{name}.{take}.wav'
            if path.exists():
                continue
            pipe = pipe or MossSoundEffectPipeline.from_pretrained(str(TOOLS / 'models/MOSS-SoundEffect-v2.0-bf16'))
            began = time.time()
            audio = pipe(sound['say'], seconds=sound['seconds'], seed=take * 101, num_inference_steps=sound.get('steps', 60),
                         max_inference_seconds=sound.get('room', 30), progress_bar_cmd=lambda x: x)
            soundfile.write(path, np.array(audio[0, 0].astype(mx.float32)), pipe.sample_rate, subtype='PCM_24')
            print(path.name, f'made in {time.time() - began:.0f} s', flush=True)


main()
