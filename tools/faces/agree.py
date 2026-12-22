"""Do the three views of a face sheet show one head? Twelve heights: front, three-quarter and side.

    python tools/faces/agree.py [marks.json]

The marks in people/sheets.json were read by eye off strips enlarged five times, good to about one pixel. Heights are
the only distances that all three views share. The Rail King's lips and chin are under his beard, so his marks there
are the bottom of the lower lip and the tie of the beard.
"""
import json
import sys
from itertools import combinations
from pathlib import Path

PAIRS = [('crown', 'brow'), ('crown', 'eye'), ('crown', 'nose'), ('crown', 'lip'), ('crown', 'chin'), ('eye', 'nose'),
         ('eye', 'lip'), ('eye', 'chin'), ('nose', 'lip'), ('nose', 'chin'), ('lip', 'chin'), ('ear top', 'ear low')]


def worst(marks, a, b):
    """the distance in each view, and the biggest gap between any two views in percent"""
    d = [marks[b][v] - marks[a][v] for v in range(3)]
    return d, max(abs(p - q) / min(p, q) for p, q in combinations(d, 2)) * 100


if __name__ == '__main__':
    bad = 0
    path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).parent / 'people' / 'sheets.json'
    for who, marks in json.loads(path.read_text()).items():
        print(f"{who:26}{'front':>8}{'quarter':>8}{'side':>8}{'apart':>8}")
        for a, b in PAIRS:
            d, off = worst(marks, a, b)
            bad += off > 3
            print(f"  {a + ' to ' + b:24}" + ''.join(f'{x:8.1f}' for x in d) + f"{off:7.1f}%{'  TOO FAR' if off > 3 else ''}")
    print('every distance agrees within 3%' if not bad else f'{bad} distances are more than 3% apart')
    sys.exit(bad > 0)
