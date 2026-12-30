import json,gzip,pathlib,collections,subprocess,sys,hashlib
p=pathlib.Path(sys.argv[1]);pin=sys.argv[2];load=lambda q:json.load(gzip.open(p/q) if q.endswith('.gz') else open(p/q))
raw=load('current-native-raw.json.gz');ledger=load('all-native-owner-reconciliation.json.gz');rem=load('remaining-uncovered-eligible.json.gz');rank=load('current-ranked-refs.json.gz');co=load('conditional-system-cohorts.json.gz')
def key(r):return json.dumps([r['cell'],r['row'],str(r.get('piece')),r['pieceIndex'],r['center'],r['half'],r['rot'],r['paint'],r['was']],sort_keys=True,separators=(',',':'))
m={key(x):x for x in raw};assert len(m)==len(raw)==len(ledger)==5428
for r in ledger:
 assert r['key']==key(r)
 src=m[r['key']]
 for k,v in src.items():assert r[k]==v,(k,r['key'])
 assert len(r['nativeMeshHash'])==64
assert len({x['key'] for x in ledger})==len(ledger)
assert {r['key'] for r in rem}=={r['key'] for r in ledger if r['class'].startswith('uncovered')}
assert len(rem)==4235 and all(not x['priorGeomTarget'] and x['far'] and x['phone'] and not x['remainingEligibilityReasons'] for x in rem)
def rk(r):return (r['cell'],r['row'],str(r['piece']),tuple(r['center']),tuple(r['half']))
refs={};counts=collections.Counter()
for r in ledger:
 for s in r['actualSourceSamples']:
  k=(rk(r),s['lens'])
  assert k not in refs
  refs[k]=s
  counts[(r['group'],r['class'])]+=s['pixels'] if not s['nearCell'] and not s['possibleCards130'] and not s['skyline'] else 0
assert len(refs)==len(rank)==935
for r in rank:
 s=refs[(rk(r),r['lens'])]
 assert all(s[k]==r[k] for k in ('pixels','wallPixels','nearCell','possibleCards130','possibleCards90','skyline'))
# The previous mesh hash match is recorded in source identity classifications; only exact null/identity quats normalized.
normalized=sum(a['confidence']=='exact-current-key-with-normalized-identity-quaternion' for x in ledger for a in x['pastCandidates'] if a['tag']=='h6-crossing')
legacy=sum(a['confidence']=='legacy-physical-shifted-row-hold' for x in ledger for a in x['pastCandidates'])
assert normalized==259 and legacy==299
keys=[k for c in co for k in c['allBroadKeys']]
assert len(keys)==len(set(keys))==2075
assert set(keys)<={x['key'] for x in rem}
tree={}
for rec in subprocess.check_output(['git','-C',pin,'ls-tree','-r','-z','HEAD']).decode().split('\0'):
 if not rec:continue
 h,n=rec.split('\t',1);tree[n]=h.split()[2]
src=load('source-receipt.json');assert all(tree[k]==v for k,v in src['sourceHashes'].items())
assert subprocess.check_output(['git','-C',pin,'rev-parse','HEAD'],text=True).strip()==src['nativeInfo']['source']
receipt={'nativeRowsCompared':len(raw),'rankRefsCompared':len(rank),'remainingQueueRowsCompared':len(rem),'normalizedIdentityQuaternions':normalized,'legacyPhysicalRowDriftMatches':legacy,'uniqueConditionalBroadRowKeys':len(keys),'currentSourceDependenciesExact':len(src['sourceHashes']),'actualRankCounts':{g:{cl:n for (gg,cl),n in counts.items() if gg==g} for g in ('283','4931')},'scope':'Independent file identity and rank conservation verification. Every current raw record matches same ledger record byte/value fields. Every rank sample preserved exactly. No modeled asset or game rendering.'}
(p/'independent-validation.json').write_text(json.dumps(receipt,indent=2)+'\n')
print(json.dumps(receipt,indent=2))
