# Reproduce candidate from the exact public source without modifying the checkout.
from pathlib import Path
import sys,hashlib
p=Path(__file__).resolve().parent
root=Path(sys.argv[1]);variant=Path(sys.argv[2]);output=Path(sys.argv[3])
src=(root/'pages/city/look.ts').read_text()
assert hashlib.sha1(b'blob '+str(len(src.encode())).encode()+b'\0'+src.encode()).hexdigest()=='18a418ed33cf5966ff3477b042d6a9d2817814aa'
a='lit: THREE.Node, near?: NearLook): THREE.MeshStandardNodeMaterial'
b='lit: THREE.Node, near?: NearLook, retainEnabled = false, retainAmount: THREE.Node = float(0), retainStyle: THREE.Node = float(0), retainAudit = false, retainCone: THREE.Node = float(.001)): THREE.MeshStandardNodeMaterial'
before='  if (!near) { m.colorNode = c; return m; }'
assert src.count(a)==src.count(before)==1
output.write_text(src.replace(a,b).replace(before,variant.read_text()+before))
