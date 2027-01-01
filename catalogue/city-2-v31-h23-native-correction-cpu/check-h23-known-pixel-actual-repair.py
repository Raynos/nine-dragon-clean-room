"""Exact same-source H23 actual WebGPU correction test versus immutable H22 GPU captures."""
import pathlib,sys,json,hashlib,numpy as np
from PIL import Image
P,G=map(pathlib.Path,sys.argv[1:3]);r=json.load(open(G/'actual-gpu-goodnight-guard-failure-trace.json'));assert r['sourcePin']=='854c5ef61bb0f3c9c8b8d782481c63d98c72c081'
assert hashlib.sha256((G/'package-sha256.txt').read_bytes()).hexdigest()=='cb729d162fcc6ec9e9949cb134c5dee77df4bb7c12d091477d849e549e612d07'
im=lambda p:np.asarray(Image.open(p).convert('RGB')).astype(np.int16)
rows=[]
for k in [1,0,2,3]:
 x=P/f'{k}-phase-stock.png';y=G/f'{k}-phase-stock.png';c=P/f'{k}-phase-candidate.png';q=G/f'{k}-phase-candidate.png'
 if not x.exists() or not c.exists():continue
 a,b=im(x),im(c);delta=np.abs(a-b).max(2);rec={'lens':k,'actualH23CandidateSignificant':int((delta>=8).sum())}
 if y.exists() and q.exists():
  old=im(y);oldcand=im(q);control=np.abs(a-old).max(2);oldDelta=np.abs(old-oldcand).max(2)
  rec.update(H22H23StockControlChangedPixels=int((control>0).sum()),H22H23StockControlSignificantPixels=int((control>=8).sum()),H22H23StockControlPeakChannelDelta=int(control.max()),H22PriorCandidateSignificantPixels=int((oldDelta>=8).sum()),H23RemainingPriorChangedSignificantPixels=int(((oldDelta>=8)&(delta>=8)).sum()))
 if k==1:
  known=[]
  for p in r['cases']:
   row,col=p['row'],p['column'];assert y.exists() and q.exists() and old[row,col].tolist()==p['actualStockRGB'] and oldcand[row,col].tolist()==p['actualCandidateRGB']
   known.append({'row':row,'column':col,'piece':p['exactCurrentFirstHitOwner'],'face':p['exactCurrentFirstHitFace'],'H22StockRGB':old[row,col].tolist(),'H22CandidateRGB':oldcand[row,col].tolist(),'H23StockRGB':a[row,col].tolist(),'H23CandidateRGB':b[row,col].tolist(),'H23PriorStockControlPeakDelta':int(control[row,col]),'H22ActualCandidatePeakDelta':int(oldDelta[row,col]),'H23ActualCandidatePeakDelta':int(delta[row,col]),'H23RestoredKnownPixelSignificantPass':bool(delta[row,col]<8 and control[row,col]<8)})
  rec['fourKnownPriorFailureCoordinates']=known;rec['allFourKnownPriorFailureCoordinatesPass']=all(p['H23RestoredKnownPixelSignificantPass'] for p in known)
 rows.append(rec)
(P/'h23-actual-known-protected-pixel-repair-receipt.json').write_text(json.dumps({'scope':'Actual same selected current native source H23 versus immutable H22 GPU RGB, exact same lens/control and no guard metric relaxation; four previous known significant coordinates explicitly compared. No full game.','rows':rows},indent=2)+'\n')
print(json.dumps(rows,indent=2))
