"""Listens to every clip with Whisper and says where it did not hear the words that should be there.

  python tools/sound/hear.py jobs.json folder/ --model <ggml-medium.bin>        writes folder/heard.json

Error is wrong words over right words. Names are told to it, since nobody spells Zhen by ear. It cannot say whether a
voice is any good: only a person can.
"""
import argparse
import json
import re
import subprocess
import tempfile
from pathlib import Path

args = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
args.add_argument('jobs', type=Path)
args.add_argument('folder', type=Path)
args.add_argument('--model', type=Path, required=True)
args = args.parse_args()

NUMBERS = {'1': 'one', '2': 'two', '3': 'three', '4': 'four', '7': 'seven', '19': 'nineteen', '40': 'forty', '40000': 'forty thousand', 'alright': 'all right'}
SAME = {'xing': 'shing', 'tau': 'tao', 'tower': 'tao', 'tal': 'tao', 'tow': 'tao', 'jen': 'zhen', 'gen': 'zhen', 'wren': 'ren', 'shin': 'shing', 'hoe': 'ho', 'ok': 'okay', 'yoon': 'yun', 'yune': 'yun'}


def words(text):
    text = re.sub(r'\[.*?\]|\(.*?\)', ' ', text).lower().replace('’', '').replace("'", '').replace(',000', '000')
    out = []
    for word in re.findall(r"[a-z0-9']+", text):
        out += NUMBERS.get(word, SAME.get(word, word)).split()
    return out


def distance(a, b):
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        now = [i]
        for j, y in enumerate(b, 1):
            now.append(min(row[j] + 1, now[-1] + 1, row[j - 1] + (x != y)))
        row = now
    return row[-1]


heard = {}
with tempfile.TemporaryDirectory() as tmp:
    for job in json.loads(args.jobs.read_text()):
        for take in range(1, job['takes'] + 1):
            clip = args.folder / f"{job['id']}.{take}.wav"
            if not clip.exists():
                continue
            flat = f'{tmp}/a.wav'
            # (a second of quiet at each end: Whisper loses a word that starts at once)
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(clip), '-af', 'adelay=700,apad=pad_dur=1', '-ar', '16000', '-ac', '1', flat], check=True)
            said = subprocess.run(['whisper-cli', '-m', str(args.model), '-l', 'en', '-nt', '-np', '-t', '4', '--prompt', 'Ren Tao, Zhen, Shing, Ho, Mrs Fong.', '-f', flat],
                                  capture_output=True, text=True).stdout.strip().replace('\n', ' ')
            want, got = words(job['text']), words(said)
            error = distance(want, got) / max(1, len(want))
            heard[f"{job['id']}.{take}"] = {'error': round(error, 2), 'heard': said}
            if error:
                print(f"{job['id']}.{take}  {error:.2f}  {said}   <- {job['text']}", flush=True)
(args.folder / 'heard.json').write_text(json.dumps(heard, indent=1))
print(f"{len(heard)} clips, {sum(h['error'] == 0 for h in heard.values())} heard word for word")
