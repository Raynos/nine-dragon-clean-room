import csv
from pathlib import Path
p=Path(__file__).parent
cards=list(csv.DictReader(open(p/'nd2-location-cards.tsv'),delimiter='\t'))
groups={c['parent'] for c in cards if c['number']!='0'}
rows=[]
def record(priority,group,names,origin):
 for i,name in enumerate(names.split(';'),1):
  rows.append([f'ND2-{group.upper()}-{i:02}',priority,group,name,'proposal: match bank and active route before authoring',origin,'not built or verified missing'])
for line in (p/'shared-targets.txt').read_text().splitlines():
 pri,group,names=line.split('|')
 if group=='skyline' and pri=='P1':group='skyline-secondary'
 record(pri,group,names,'city-wide; bind to reviewed route/LOD first')
for line in (p/'district-targets.txt').read_text().splitlines():
 group,names=line.split('|');assert group in groups
 record('P1',group,names,'src/districts/'+group+'/')
rows.sort(key=lambda r:r[1])
assert len(set(r[0] for r in rows))==len(rows)
assert groups==set(r[2] for r in rows)&groups
with open(p/'ranked-targets.csv','w',newline='') as f:
  w=csv.writer(f);w.writerow(['id','priority','scope','proposed_asset_or_upgrade','reuse_gate','placement_source','status']);w.writerows(rows)
print(len(rows),sorted(groups))
