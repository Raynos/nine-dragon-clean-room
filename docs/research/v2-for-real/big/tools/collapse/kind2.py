import sys,time,kind,game_city,numpy as np,core
T=time.time(); old=core.Run._note
def note(self,rnd,before,note,h=0): old(self,rnd,before,note,h); print(rnd,self.history[-1]['fell'],'%.0fs'%(time.time()-T),note[:1],flush=True)
core.Run._note=note
m=sys.argv[1]; c,r=kind.go('mass alone, '+m,game_city.city(m,streets=False,wind=float(sys.argv[3])),.1,int(sys.argv[2]))
h=[x['fell'] for x in r.history]; print('fell per round',h[:40],'...',h[-12:]); f=r.first; j=np.flatnonzero(c.outer&~c.earth&(f['use']>=1)); print('over breaking, first look: height of joint',np.percentile(c.jp[j,1],[0,10,50,90,100]).round(),'why',np.bincount(f['why'][j]),'across',(np.abs(c.jf[j,0,1])<.5).mean().round(2),'big blocks',(c.half[c.jb[j]].max(1)>9).mean().round(2)); np.save(f'out/mass_{m}.npy',r.fell)
