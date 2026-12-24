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

ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
TENS = 'zero ten twenty thirty forty fifty sixty seventy eighty ninety'.split()


def number(n):
    if n >= 1000:
        return number(n // 1000) + ' thousand' + (' ' + number(n % 1000) if n % 1000 else '')
    if n >= 100:
        return number(n // 100) + ' hundred' + (' ' + number(n % 100) if n % 100 else '')
    return ONES[n] if n < 20 else TENS[n // 10] + (' ' + ONES[n % 10] if n % 10 else '')


NUMBERS = {**{str(n): number(n) for n in [*range(1000), *range(1000, 100000, 1000)]}, '640': 'six forty', '610': 'six ten', '610s': 'six tens', 'alright': 'all write', 'mister': 'mr', 'goodnight': 'good night'}
# (what sounds the same is the same: buy and by)
SAME = {'tyre': 'tire', 'cole': 'coal', 'waits': 'weights', 'caddies': 'catties', 'mold': 'mould', 'steal': 'steel', 'bail': 'bale', 'bails': 'bales', 'story': 'storey', 'draft': 'draught', 'real': 'reel', 'rumor': 'rumour', 'hmm': 'hm', 'around': 'round', 'oar': 'or', 'quay': 'key', 'poor': 'pour', 'wa': 'wah', 'woz': 'wahs', 'kneez': 'knees', 'cam': 'kam', 'hau': 'how', 'programme': 'program', 'pane': 'pain', 'nought': 'not', 'shhh': 'shh', 'suen': 'suwan', 'onto': 'on two', 'into': 'in two', 'blew': 'blue', 'kao': 'kau', 'namm': 'nam', 'kuang': 'kwong', 'til': 'till', 'brake': 'break', 'brakes': 'breaks', 'tsai': 'tse', 'tsay': 'tse', 'knot': 'not', 'lamb': 'lam', 'xing': 'shing', 'moch': 'mok', 'peng': 'pang', 'bose': 'bos', 'mom': 'mum', 'moms': 'mums', 'seung': 'sung', 'kyoo': 'kiu', 'q': 'kiu', 'tie': 'tai', 'thai': 'tai', 'tahk': 'tak', 'tack': 'tak', 'ung': 'ng', 'tahm': 'tam', 'tom': 'tam', 'chung': 'cheung', 'kwang': 'kwong', 'cue': 'queue', 'soared': 'sword', 'residence': 'residents', 'sheck': 'shek', 'bohs': 'bos', 'buy': 'by', 'bye': 'by', 'their': 'there', 'theyre': 'there', 'youre': 'your', 'to': 'two', 'too': 'two', 'for': 'four', 'hear': 'here', 'know': 'no', 'right': 'write', 'hole': 'whole', 'sea': 'see', 'sun': 'son', 'threw': 'through', 'wear': 'where', 'knew': 'new', 'won': 'one', 'ate': 'eight', 'grey': 'gray', 'colour': 'color', 'metres': 'meters', 'metre': 'meter', 'mock': 'mok', 'sze': 'see', 'tsay': 'tse', 'xie': 'tse', 'syoo': 'siu', 'sue': 'siu', 'oh': 'au', 'ow': 'au', 'loh': 'lo', 'low': 'lo', 'boh': 'bo', 'beau': 'bo', 'bow': 'bo', 'kwahn': 'kwan', 'quan': 'kwan', 'soong': 'sung', 'song': 'sung', 'xings': 'shings', 'wus': 'woos', 'heals': 'heels', 'neighbors': 'neighbours', 'neighbor': 'neighbour', '6th': 'sixth', 'xing': 'shing', 'tau': 'tao', 'tower': 'tao', 'tal': 'tao', 'tow': 'tao', 'jen': 'zhen', 'gen': 'zhen', 'wren': 'ren', 'shin': 'shing', 'hoe': 'ho', 'ok': 'okay', 'yoon': 'yun', 'yune': 'yun', 'fay': 'fei', 'faye': 'fei', 'fays': 'feis', 'wail': 'whale', 'woo': 'wu', 'cang': 'kang', 'kong': 'kang', 'soo': 'su', 'sue': 'su', 'wahn': 'wan', 'juan': 'wan', 'foong': 'fong', 'stare': 'stair', 'stares': 'stairs', 'mock': 'mok', 'mocks': 'moks', 'metres': 'meters', 'grey': 'gray'}


def words(text, digits=False, short=False):
    text = re.sub(r'(?<=\d),(?=\d{3})', '', re.sub(r'\[.*?\]|\(.*?\)', ' ', text)).lower().replace(' …', '').replace('’', "'").replace("'ll", ' will').replace("'ve", ' have').replace("'re", ' are').replace("'s", 's' if short else ' is').replace("'", '').replace(',000', '000').replace('any more', 'anymore').replace('for ever', 'forever').replace('hundred and ', 'hundred ').replace('thousand and ', 'thousand ').replace('a hundred', 'one hundred').replace('a thousand', 'one thousand').replace('ive a ', 'i have a ')
    if digits:
        text = re.sub(r'\d(?=\d)', r'\g<0> ', text)
    text = re.sub(r'(?<=[a-z]{3})iz(?=(e|es|ed|ing)\b)', 'is', text)  # (apologize, apologise)
    out = []
    for word in re.findall(r"[a-z0-9']+", text):
        # (Shek's as well as Shek)
        same = SAME.get(word) or (SAME[word[:-1]] + 's' if word.endswith('s') and word[:-1] in SAME else word)
        out += (NUMBERS.get(word) or (number(int(word)) if word.isdigit() and len(word) < 7 else same)).split()
    return out


def distance(a, b):
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        now = [i]
        for j, y in enumerate(b, 1):
            now.append(min(row[j] + 1, now[-1] + 1, row[j - 1] + (x != y)))
        row = now
    return row[-1]


def wrong(want, said):
    """Wrong words over right words. Watergate and water gate are the same, and so are 417 and four-one-seven, and stairs and stair's"""
    if re.search(r'\[[^\]]*laugh', want):  # (a laugh that was asked for isn't a word too many)
        said = re.sub(r'\b(?:ha[\s,-]*)+\b', '', said, flags=re.I)
    # (nobody can hear whether she's stopped or she stopped)
    want, said = (re.sub(r"\b(he|she|it)['’]s (?=s)", r'\1 ', x, flags=re.I) for x in (want, said))
    a, tries = words(want), [words(said), words(said, True)]
    return 0 if ''.join(a) in [''.join(b) for b in tries] or words(want, False, True) == words(said, False, True) else round(min(distance(a, b) for b in tries) / max(1, len(a)), 2)


heard = {}
with tempfile.TemporaryDirectory() as tmp:
    for job in json.loads(args.jobs.read_text()):
        han = re.search('[\u4e00-\u9fff]', job['text'])
        for take in range(1, job['takes'] + 1):
            clip = args.folder / f"{job['id']}.{take}.wav"
            if not clip.exists():
                continue
            flat = f'{tmp}/a.wav'
            # (a second of quiet at each end: Whisper loses a word that starts at once)
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(clip), '-af', 'adelay=700,apad=pad_dur=1', '-ar', '16000', '-ac', '1', flat], check=True)
            said = subprocess.run(['whisper-cli', '-m', str(args.model), '-l', 'zh' if han else 'en', '-nt', '-np', '-t', '4', *([] if han else ['--prompt', 'Ren Tao, Zhen, Uncle Shing, Ho, Mrs Fong, Kang, Fei, Yun, Madam Rain, Foreman Wu, Mrs Peng, Su Wan, Bo, Wen, Ping, Kit, Mrs Au, Mr Tse, Miss Kwan, Mr Gao, Lady Sung, Master Lo, Captain Yip, Old Sze, Siu, General Mok.']), '-f', flat],
                                  capture_output=True, text=True).stdout.strip().replace('\n', ' ')
            # (Chinese is only written down here: whoever reads it says whether it is right)
            error = 1 if han else wrong(job['text'], said)
            heard[f"{job['id']}.{take}"] = {'error': error, 'heard': said}
            if error:
                print(f"{job['id']}.{take}  {error:.2f}  {said}   <- {job['text']}", flush=True)
(args.folder / 'heard.json').write_text(json.dumps(heard, indent=1))
print(f"{len(heard)} clips, {sum(h['error'] == 0 for h in heard.values())} heard word for word")
