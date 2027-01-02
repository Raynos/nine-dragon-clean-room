"""Regenerate exactly two release GLBs while keeping all split component artifacts temporary."""
from pathlib import Path
import shutil,subprocess,tempfile,sys,hashlib,json
from combine_canopy import concat,FRAME,PAPER,OUT
from verify_exact_components import verify
D=Path(__file__).resolve().parents[1];deck='full-timber-walkthrough-deck-and-cross-trestles.glb'
with tempfile.TemporaryDirectory(prefix='independent-canopy-build-')as tmp:
 T=Path(tmp)
 for src in ['v2','paper-only']:
  dest=T/src;dest.mkdir()
  for p in (D/src).glob('*.py'):shutil.copy2(p,dest/p.name)
  subprocess.run([sys.executable,str(dest/'build.py')],check=True)
 frame=T/'v2/models'/FRAME;paper=T/'paper-only/models'/PAPER;dest=D/'combined/models'/OUT
 concat(frame,paper,dest);r=verify(frame,paper,dest);(D/'combined/exact-component-parity.json').write_text(json.dumps(r,indent=2)+'\n')
 p=D/'v2/models'/deck;p.parent.mkdir(exist_ok=True,parents=True);shutil.copy2(T/'v2/models'/deck,p)
 print('Combined canopy:',r['sha256'],'Deck:',hashlib.sha256(p.read_bytes()).hexdigest())
