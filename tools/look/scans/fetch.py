"""Fetches the raw scans named in src/look/scans/sets.json from Poly Haven, 2,048 pixels wide (row L2). About 250 MB.

  python3 tools/look/scans/fetch.py <folder>
"""
import json
import sys
import urllib.request
from pathlib import Path

AGENT = {'User-Agent': 'nine-dragon-build'}
KINDS = {'Diffuse': 'colour', 'nor_gl': 'normal', 'arm': 'arm', 'Displacement': 'height'}


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=AGENT)) as answer:
        return answer.read()


if __name__ == '__main__':
    for one in json.loads((Path(__file__).parents[3] / 'src/look/scans/sets.json').read_text())['sets']:
        folder = Path(sys.argv[1]) / one['scan']
        folder.mkdir(parents=True, exist_ok=True)
        files = json.loads(get(f"https://api.polyhaven.com/files/{one['scan']}"))
        for theirs, ours in KINDS.items():
            to = folder / f'{ours}.jpg'
            if not to.exists():
                to.write_bytes(get(files[theirs]['2k']['jpg']['url']))
        print(one['scan'], flush=True)
