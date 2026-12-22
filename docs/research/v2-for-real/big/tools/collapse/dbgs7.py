exec(open('dbgs6.py').read().split("c=r.c; g=")[0])
c=r.c; l=r.last
for j in np.argsort(-l['use'])[:4]: a,b=c.ja[j],c.jb[j]; print(c.pieces[c.pc[a]]['id'],c.pieces[c.pc[b]]['id'],'use',l['use'][j].round(2),'why',l['why'][j],'on',r.on[j],'broke',r.broke[j],'hinge',r.hinge[j],'slip',r.slip[j],'slid',r.slid[j],'area',c.area[j].round(2),'Q',l['Q'][l['case'][j]%3,j].round(1) if l['Q'].ndim==3 else '')
print([(h['round'],h['fell'],h['hinged'],h['note']) for h in r.history])
