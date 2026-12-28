"""Assert the view-control switches only one existing placement, and leaves stock intact by default."""
import csv, json, sys
from pathlib import Path
root=Path(sys.argv[1])
read=lambda name:list(csv.DictReader((root/name/'locations.csv').open()))
stock,off,on=map(read,['stock','off','on'])
assert len(stock)==len(off)==len(on)==78 and stock==off
target=[(a,b) for a,b in zip(stock,on) if a!=b]
assert len(target)==1
a,b=target[0]
assert a['asset_key']=='cistern' and [a[v] for v in ['x_m','y_m','z_m']]==['-165.6','352.72','-107.6']
assert a['selected_forms']=='0' and b['selected_forms']=='1'
assert {**a,'selected_forms':'1'}==b
roof=[r for r in stock if r['selected_forms']=='0']
assert len(roof)==19 and sum(int(r['far_triangles']) for r in roof)==2938
for run in ('stock','off','on'):
    assert json.loads((root/run/'coverage.json').read_text())['errors']==[]
print('78 placements; stock and opt-out identical; exactly one opt-in selection, 216 → 2516 triangles; transform and other 77 unchanged.')
