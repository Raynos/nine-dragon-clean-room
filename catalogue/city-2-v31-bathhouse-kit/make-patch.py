"""Produce a native game patch from the opt-in art module without writing game checkout."""
import difflib,sys
from pathlib import Path
root=Path(sys.argv[1]);pkg=Path(sys.argv[2]); path='src/zone/rooms/kinds.ts'
old=(root/path).read_text()
a="import { NINE } from './nine';"
b=a+"\nimport { bathArtEnabled, bathArtPiece } from './bath-kit';"
x="pieces: l.with ? [...p.pieces, ...l.with] : p.pieces,"
y="pieces: l.kind === 'baths' && bathArtEnabled() ? (l.with ? [...p.pieces, ...l.with] : p.pieces).map(bathArtPiece) : l.with ? [...p.pieces, ...l.with] : p.pieces,"
assert old.count(a)==old.count(x)==1
new=old.replace(a,b).replace(x,y)
diff=lambda before,after,fromfile,tofile: ''.join(difflib.unified_diff(before.splitlines(True),after.splitlines(True),fromfile,tofile,n=3))
target='src/zone/rooms/bath-kit.ts'
patch='diff --git a/'+path+' b/'+path+'\n'+diff(old,new,'a/'+path,'b/'+path)
patch+='diff --git a/'+target+' b/'+target+'\nnew file mode 100644\n'+diff('',(pkg/'bath-kit.ts').read_text(),'/dev/null','b/'+target)
(pkg/'bathhouse-cedar.patch').write_text(patch)
