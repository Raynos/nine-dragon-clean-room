from pathlib import Path
import json,gzip,re
P=Path(__file__).parent
D=json.load(gzip.open(P/'v31-far-art-pilot-data.json.gz'))
assert len(D['cells'])==29
allow={s['piece']:[s['sourceGroup'],s['nativeHash'],s['paint']['as'],s['phase'],s['design'],s['preserveBottom'],s['sourceShape'],s['sourceKind']] for s in D['cells']}
assert len(allow)==29
p=P/'opaque-deck-adapter.ts';text=p.read_text()
pattern=r'^const ALLOWED:Record<string,readonly \(string\|number\|boolean\)\[\]> = .*;$'
result,n=re.subn(pattern,'const ALLOWED:Record<string,readonly (string|number|boolean)[]> = '+json.dumps(allow,separators=(',',':'))+';',text,flags=re.M)
assert n==1
p.write_text(result)
print('restricted current allowlist',len(allow))
