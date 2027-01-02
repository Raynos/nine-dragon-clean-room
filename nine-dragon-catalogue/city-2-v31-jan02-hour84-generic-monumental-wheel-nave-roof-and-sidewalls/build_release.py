"""Reproduce only two approved static architecture GLBs; intermediate builder outputs remain temporary."""
from pathlib import Path
import shutil,subprocess,tempfile,sys,hashlib,json
D=Path(__file__).resolve().parent
roles={'canonical':'paired-broad-mineral-lined-industrial-sidewalls.glb','roof-v2':'monumental-industrial-roof-soffit-and-cross-beams.glb'}
with tempfile.TemporaryDirectory(prefix='industrial-nave-art-') as tmp:
 T=Path(tmp)
 for folder,name in roles.items():
  dest=T/folder;dest.mkdir()
  for f in (D/folder).glob('*.py'):shutil.copy2(f,dest/f.name)
  subprocess.run([sys.executable,str(dest/'build.py')],check=True)
  p=D/folder/'models'/name;p.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(dest/'models'/name,p);print(name,hashlib.sha256(p.read_bytes()).hexdigest())
