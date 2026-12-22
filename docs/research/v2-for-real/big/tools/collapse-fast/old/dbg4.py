import cases, core, numpy as np, sys
f=cases.ALL[sys.argv[1]][0]; c=core.City(f(sys.argv[2]=='1').d); r=core.Run(c,max_rounds=int(sys.argv[3]),log=print).go(); f=r.first
for i in np.flatnonzero(r.fell>=0)[:int(sys.argv[4])]: print(c.pieces[c.pc[i]]['id'],c.pos[i].round(1),'round',r.fell[i],r.why[i],'u',f['u'][0,i].round(3),'rho',f['rho'][i].round(2),'cut',f['cut'][i].round(2))
