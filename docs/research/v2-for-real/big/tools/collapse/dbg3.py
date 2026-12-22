import cases, core, numpy as np, sys
f=cases.ALL[sys.argv[1]][0]; c=core.City(f(True).d); r=core.Run(c,max_rounds=1,log=print).go(); f=r.first
o=np.argsort(-f['use'])[:10]
for j in o: print('use',f['use'][j].round(2),'why',f['why'][j],'case',f['case'][j],'earth',c.earth[j],'t',c.jt[j],c.pieces[c.pc[c.ja[j]]]['id'],c.pieces[c.pc[c.jb[j]]]['id'],'y',c.jp[j].round(1),'w',c.w1[j].round(1),c.w2[j].round(1),'G',f['Q'][0,j].round(0),'X',f['Q'][1,j].round(0),'Z',f['Q'][2,j].round(0),'lim',c.lim[j,:4])
print('rho',f['rho'].round(2)[:40],'sway',np.abs(f['u'][1,:,0]).max(),np.abs(f['u'][2,:,2]).max())
