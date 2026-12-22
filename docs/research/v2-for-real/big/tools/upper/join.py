import os
H=os.path.dirname(os.path.abspath(__file__)); out=''
for q in '0a1bcdefghiljk':
    f=f'{H}/upper_{q}.py'
    if os.path.exists(f): out+=open(f).read().rstrip()+'\n'
open(H+'/upper.py','w').write(out); print(len(out),'characters')
