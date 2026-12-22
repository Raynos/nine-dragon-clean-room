"""Makes takes of a piece of music with Stable Audio 3 Medium (Stability AI Community licence: show "Powered by
Stability AI"; free below 1M US dollars a year; register before anything is sold).

  python tools/sound/stable.py tools/sound/score.json out/ --weights <stable-audio-3-medium> [piece ...]

Run it with the python of a stable-audio-3 checkout. It reads the pieces that have "stable": the words for this model,
which keeps the speed it is asked for and plays through to the end. Takes are <piece>.<seed>.wav; one that is there is kept.
"""
import argparse
import json
import os
import time
from pathlib import Path

os.environ.setdefault('HF_HUB_OFFLINE', '1')
args = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
args.add_argument('score', type=Path)
args.add_argument('out', type=Path)
args.add_argument('pieces', nargs='*')
args.add_argument('--weights', type=Path, required=True)
args = args.parse_intermixed_args()

import soundfile
import torch
from stable_audio_3.loading_utils import load_diffusion_cond
from stable_audio_3.model import StableAudioModel

config = json.loads((args.weights / 'model_config.json').read_text())


def local(node):
    """the text encoder lies beside the weights: nothing is fetched"""
    for x in node.values() if isinstance(node, dict) else node if isinstance(node, list) else ():
        local(x)
    if isinstance(node, dict) and node.get('type') == 't5gemma' and isinstance(node.get('config'), dict):
        c = node['config']
        c['model_path'] = str(args.weights / c.pop('subfolder', 't5gemma-b-b-ul2'))
        c.pop('repo_id', None)


local(config)
where = 'mps' if torch.backends.mps.is_available() else 'cpu'
net = load_diffusion_cond(config, str(args.weights / 'model.safetensors'), device=where, model_half=False)
net.use_lora, net.lora_names = False, []
model = StableAudioModel(net, config, where, False)
args.out.mkdir(parents=True, exist_ok=True)
for name, piece in json.loads(args.score.read_text()).items():
    if 'stable' not in piece or (args.pieces and name not in args.pieces):
        continue
    for seed in piece['seeds']:
        path = args.out / f'{name}.{seed}.wav'
        if path.exists():
            continue
        began = time.time()
        audio = model.generate(prompt=piece['stable'], duration=piece['seconds'], steps=piece.get('steps', 8), cfg_scale=piece.get('cfg', 1.0), seed=seed)
        audio = audio[0] if audio.dim() == 3 else audio
        # (it often goes over full scale: turned down as a whole, or the tops would be cut off flat)
        audio = audio.float().cpu()
        audio = audio / max(1.0, float(audio.abs().max()) * 1.05)
        soundfile.write(path, audio.numpy().T, config['sample_rate'], subtype='PCM_24')
        print(path.name, f'made in {time.time() - began:.0f} s', flush=True)
