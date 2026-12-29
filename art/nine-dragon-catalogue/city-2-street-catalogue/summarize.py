"""Validate and summarize the pinned runtime trace; package full data in small reproducible gzip shards."""
import collections as C
import csv, gzip, io, json, pathlib, shutil, sys
src, dst = map(pathlib.Path, sys.argv[1:3])
dst.mkdir(exist_ok=True, parents=True)
doc = json.loads((src/'coverage.json').read_text())
stats, coverage = doc['stats'], doc['coverage']
with (src/'placements.csv').open(newline='') as f:
    reader = csv.DictReader(f); columns = reader.fieldnames; rows = list(reader)
with (src/'facades.csv').open(newline='') as f:
    facades = list(csv.DictReader(f))
assert len(rows) == stats['positiveRootDraws']
assert len(facades) == stats['facadeRequests']
assert len(coverage) == stats['modules'] == 133
assert all(r['status'] == 'ran' for r in coverage)
assert len({(x['district'], x['ordinal']) for x in rows}) == len(rows)
assert all(x['nested'] == 'false' and int(x['triangles']) > 0 for x in rows)
assert len({(x['district'], x['ordinal']) for x in facades}) == len(facades)
assert sum(int(x['pane_records']) for x in facades) == stats['facadePanes']
assert C.Counter(x['part'] for x in rows) == stats['parts']
assert [(r['seed'], r['distant']) for r in facades if r['district']=='hanging-village' and r['seed'] in ('1780','1626')] == [('1780','true'),('1626','true')]
def dump(file, fields, records):
    with (dst/file).open('w', newline='') as f:
        w=csv.writer(f, lineterminator='\n'); w.writerow(fields); w.writerows(records)
parts = sorted(stats['parts'])
dist = C.defaultdict(C.Counter)
far = C.Counter()
for r in rows:
    dist[r['district']][r['part']] += 1
    if r['distant']=='true': far[r['district']] += 1
fac = C.Counter(r['district'] for r in facades)
dump('by-module.csv', ['module','positive_root_draws','marked_distant','facade_requests',*parts],
     [(r['district'],sum(dist[r['district']].values()),far[r['district']],fac[r['district']],*(dist[r['district']][p] for p in parts)) for r in coverage])
for n,i in enumerate(range(0,len(rows),1600),1):
    buf=io.StringIO(newline=''); w=csv.DictWriter(buf,columns,lineterminator='\n')
    w.writeheader(); w.writerows(rows[i:i+1600])
    with (dst/f'placements-{n:02}.csv.gz').open('wb') as stream:
        stream.write(gzip.compress(buf.getvalue().encode(),compresslevel=9,mtime=0))
shutil.copy(src/'coverage.json',dst/'coverage.json')
shutil.copy(src/'facades.csv',dst/'facades.csv')
print('Explicit distant draw calls:', dict(far)); print('Facade requests:', dict(fac))
