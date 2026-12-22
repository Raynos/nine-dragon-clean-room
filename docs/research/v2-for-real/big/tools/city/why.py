"""OLD WIND: this script still uses one share of wind for the whole run, not wind.py. Good for a look at what is hot, never for a count.
why.py group : the first pieces to go and what they were joined to, round by round"""
import sys, os, teststand as t, core, collections
n=sys.argv[1]; d,_=t.export(t.pick(n),n); f,_,_=t.fair_wind(d); d['wind']=f; d=t.double(d,float(os.environ.get('LOAD','1'))); c=core.City(d,log=lambda *a:None); r=core.Run(c,log=lambda *a:None).go(); rep=[q for q in r.report() if q['fell']>0]; print(n,len(rep),'pieces fell')
k=lambda i:''.join(ch for ch in '.'.join(i.split('.')[1:]) if not ch.isdigit())
for rd in range(0,14):
    w=[q for q in rep if q['round']==rd]
    if w: print(' round',rd,len(w),[(q['id'],round(q['load']),q['limit'],q['reason'][:40]) for q in w[:4]])
print(' joints that broke first:'); 
for h in r.history[:3]: print({a:(b if not hasattr(b,'__len__') or len(b)<6 else len(b)) for a,b in h.items() if a!='on'})
