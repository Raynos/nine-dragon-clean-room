"""Four small things the shared exporter and the shared runner should know. sync.py runs this on my copies as long as tools/city does not have them; it changes nothing when they are there.
 bolts  a list of [middle, size, yaw]: the block of rock a piece is bolted to, worked out from the real cliff when the city is built (upper_j.py)
 raw    the pieces the tester gets in place of this one, and rawj, their joints (the beach roof: ribs, seats, loose rock)
 sail   kN from the west and from the south at 1.3 q on things that are only drawn but hang outside: signs, awnings, balconies, huts. The piece that carries them takes it"""
def sub(fn,a,b,mark):
    s=open(fn).read()
    if mark in s: return
    assert s.count(a)==1,(fn,s.count(a),a[:70]); open(fn,'w').write(s.replace(a,b)); print(fn,'knows',mark)
def main():
    sub('scene.py',"'truss',","'truss','sail','bolts','raw','rawj',","'bolts'")
    a="        if k=='x-haunch'"
    sub('teststand.py',a,"""        for n_,(m_,s_,w_) in enumerate(q.get('bolts') or ()): out.append(dict(id=f"bolt.{q['id']}{'#%d'%n_ if n_ else ''}",kind='ground',mat='rock',mid=list(m_),size=list(s_),yaw=w_)); J.append(dict(a=q['id'],b=out[-1]['id'],type='anchor'))
        if q.get('rawj') is not None: out+=[dict(r,**w) for w in q['raw']]; J+=[dict(j) for j in q['rawj']]; continue
"""+a,"q.get('bolts')")
    a="want,lost=wind.apply(d,c0); d['wind']=k;"
    sub('teststand.py',a,"want,lost=wind.apply(d,c0); hung(d,c0); d['wind']=k;","hung(d,c0)")
    a="def set_wind(d,c0):"
    sub('teststand.py',a,'''def hung(d,c0):
    """signs on arms, awnings, balconies, washing and roof huts are only drawn, but the wind finds them: their push ("sail", kN along x and z) goes on the piece that carries them"""
    got=np.zeros((len(d['pieces']),2)); np.add.at(got[:,0],c0.pc,c0.wx); np.add.at(got[:,1],c0.pc,c0.wz); tot=0.; no=0
    for i,p in enumerate(d['pieces']):
        s=(PID.get(p['id']) or {}).get('sail')
        if not s: continue
        g=list(p.get('gust',(1.,1.)))
        for a in (0,1):
            if got[i,a]>1e-3: g[a]+=s[a]/got[i,a]; tot+=s[a]
            else: no+=1
        p['gust']=g
    if tot or no: print(f'   wind on what hangs outside: {tot/1000:.1f} MN both ways together, {no} times no free face to put it on')
'''+a,'def hung(')
if __name__=='__main__': main()
