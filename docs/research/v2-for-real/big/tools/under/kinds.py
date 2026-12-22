"""the worst joints and pieces by KIND, before anything breaks, over many groups: kinds.py groups+groups [from which load, .85]. So a kind is mended everywhere, not a spot"""
import os,sys,json,re,collections; import teststand as T, core, numpy as np
lim=float(sys.argv[2]) if len(sys.argv)>2 else .85; K=collections.defaultdict(list)
def kind(i): p=i.replace('rock:','rock.').split('.'); return re.sub(r'[\d~:-]+','',('.'.join(p[1:3]) if p[0] in ('d','u') else p[0]+'/'+'.'.join(p[2:4]))+'.'+p[-1])
for names in sys.argv[1].split('+'):
    sel=[json.loads(json.dumps(q)) for q in T.pick(names)]; d,_=T.export(sel,names)
    if os.environ.get('FINE') in ('1','2'): d=T.fine(d)
    c0=T.City(json.loads(json.dumps(d)),log=lambda *a:None); T.touching(d,c0); T.set_wind(d,c0); c=T.wind.put(T.City(d,log=lambda *a:None)); f=core.Run(c,log=lambda *a:None,max_rounds=1).go().first
    nm=lambda b:c.pieces[int(c.pc[b])]['id'] if b>=0 else 'earth'; u=np.asarray(f['use'])
    room=lambda i:i.rsplit('.',1)[-1][:5] in ('homes','shops')
    for i in np.flatnonzero(u>=lim):
        a,b=nm(int(c.ja[i])),nm(int(c.jb[i]))
        if (room(a) or room(b)) and abs(float(c.jf[i][0][1]))<.5: continue          # a room only leans on the wall beside it: that joint may slip
        K[kind(a)+' - '+kind(b)+' '+str(core.WHY.get(int(f['why'][i])))].append((round(float(u[i]),2),a,b))
    cu=np.asarray(f['cut'])
    for i in np.flatnonzero(cu>=lim): K['INSIDE '+kind(nm(i))].append((round(float(cu[i]),2),nm(i),''))
for k,v in sorted(K.items(),key=lambda t:-max(t[1])[0]): v.sort(reverse=True); print(f'{v[0][0]:7.2f} x{len(v):4d}  {k:75s} worst {v[0][1]} {v[0][2]}')
