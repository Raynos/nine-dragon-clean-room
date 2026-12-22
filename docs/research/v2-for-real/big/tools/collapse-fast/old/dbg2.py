import numpy as np, core
from core import City, Run
G={'id':'rock','kind':'ground','foot':[0,-10,0],'size':[200,10,200]}
c=City({'base':-10,'pieces':[G,{'id':'t','kind':'shell','foot':[0,0,0],'size':[9,110,9]}]}); r=Run(c).go(); f=r.first
o=np.argsort(-f['use'])[:6]
for j in o: print(j,'use',f['use'][j].round(2),'why',f['why'][j],'case',f['case'][j],'earth',c.earth[j],'t',c.jt[j],'y',c.jp[j].round(1),'n',c.jf[j,0],'Q',f['Q'][0,j].round(0),f['Q'][1,j].round(0),'lim',c.lim[j].round(1))
print('tip',f['tip'],'rho',f['rho'].max(), 'sway', f['u'][1,:,0].max())
