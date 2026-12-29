"""Cross-index archived screenshots and historical walking survey, not current walkability."""
import csv, hashlib, json, sys
from collections import Counter
from decimal import Decimal
from pathlib import Path
from urllib.request import urlopen

PIN = 'e3247f04eaf35ae6a52e064511e696ecbb8e21d0'
DIR = 'docs/plans/NINE-DRAGON-CITY-SAGA/v3.1'
REPO = 'https://github.com/Raynos/nine-dragon-clean-room'
RAW = f'https://raw.githubusercontent.com/Raynos/nine-dragon-clean-room/{PIN}/{DIR}'
root = Path(sys.argv[1])
out = Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
inputs = dict()
for name in ('outside.csv', 'approaches.csv'):
    path = root / name
    if not path.exists():
        root.mkdir(parents=True, exist_ok=True)
        with urlopen(f'{RAW}/{name}', timeout=20) as r:
            path.write_bytes(r.read())
    inputs[name] = hashlib.sha256(path.read_bytes()).hexdigest()

assert inputs == {
    "outside.csv": "b6724ff4fd8968f8c8800e0c54b6893ad003b0468d8327ce89ccc62a55726f0c",
    "approaches.csv": "e8f67db01498859e043dff2cbbe97416b2007a000254fe50dc51dc5fcfdcee18",
}, "Route and shot CSVs must match the historical snapshot"

def read(name):
    with (root / name).open(newline='') as f:
        return list(csv.DictReader(f))

def write(name, rows):
    with (out / name).open('w', newline='') as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]), lineterminator='\n')
        w.writeheader()
        w.writerows(rows)

outside = read('outside.csv')
shots = read('approaches.csv')
key = lambda r: (r['cell'], *(Decimal(r[k]) for k in 'xyz'))
by_origin = {key(r): r for r in outside}
assert len(by_origin) == len(outside) == 375
hist = Counter()
for r in outside:
    a,b = r['ownerA'],r['ownerB']
    assert not b or (a and a != b and Decimal(r['metresB']) >= Decimal(r['metresA']))
    for side in 'AB':
        assert all(bool(r[k+side]) == bool(r['owner'+side]) for k in ('metres','x','y','z'))
    hist[int(bool(a))+int(bool(b))] += 1
assert hist == {0:6, 1:2, 2:367}
tags = {
    'dragon-gate':'mixed', 'west-market':'distant-priority',
    'kitchen-line':'distant-priority', 'station-road':'mixed',
    'new-tower':'close-control', 'night-market':'close-control',
    'red-door':'distant-priority', 'hum-street':'near-housing-control',
    'the-well':'lens-blocked', 'coffin-row':'close-control',
    'temple-street':'lens-blocked', 'foundry':'mixed',
    'drowned-market':'distant-priority', 'sparrow-town':'near-housing-control',
    'riverside':'lens-blocked', 'black-streets':'close-control',
    'first-station':'mixed', 'hanging-village':'near-housing-control',
    'white-wards':'distant-priority', 'goodnight-bridge':'near-housing-control',
    'four-towers':'close-control', 'kite-roofs':'mixed',
    'cloud-gardens':'mixed', 'engine-row':'near-housing-control',
    'beyond1':'near-housing-control','beyond2':'distant-priority',
    'beyond3':'near-housing-control','beyond4':'distant-priority',
    'beyond5':'close-control','beyond6':'distant-priority',
    'beyond7':'close-control','beyond8':'distant-priority',
}
joined=[]
for s in shots:
    label=s['picture'].removeprefix('field/gap-').removesuffix('-d.jpg')
    r=by_origin.get((s['cell'],Decimal(s['x']),Decimal(s['start_y'])-Decimal('.05'),Decimal(s['z'])))
    assert bool(r) == label.startswith('beyond')
    joined.append(dict(shot=label, view=tags[label], evidence=f"{REPO}/blob/{PIN}/{DIR}/{s['picture']}", cell=s['cell'], x=s['x'], start_y=s['start_y'], z=s['z'], yaw_deg=s['yaw_deg'], exterior_section=r['section'] if r else '', join='exact historical floor origin' if r else 'not in exterior route table', **{k:r[k] if r else '' for k in ('ownerA','viaA','metresA','xA','yA','zA','ownerB','viaB','metresB','xB','yB','zB')}))
assert len(joined)==32 and sum(row['join'].startswith('exact') for row in joined)==8
write('views.csv',joined)
write('outside-route-index.csv',outside)
(out/'provenance.json').write_text(json.dumps(dict(snapshot=PIN, inputs_sha256=inputs, archive_counts=Counter(tags.values()), historical_exterior_route_destination_counts=hist, exact_shot_to_route_origins=8),indent=2)+'\n')
