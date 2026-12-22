import re
A='if q.get(\'tm\'): r[\'mat\']=q[\'tm\']\n        if q.get(\'raw\') is not None: out+=[dict(r,**w) for w in q[\'raw\']]; continue\n        if q.get(\'peg\'):                                                        # a beam let into the rock: only what sticks out, held at the rock face\n            L2=L-q[\'peg\']+.3; e=(x-tx*(L/2-q[\'peg\']+.3),z-tz*(L/2-q[\'peg\']+.3)); box(r,k,(e[0]+tx*L2/2,y,e[1]+tz*L2/2),(L2,H,D),q[\'yaw\']); nr=f"peg.{q[\'id\']}"; out.append(dict(id=nr,kind=\'ground\',mat=\'rock\',firm=True,mid=[e[0]-tx*1.5,y,e[1]-tz*1.5],size=[3.,3.,2.],yaw=q[\'yaw\'])); J.append(dict(a=q[\'id\'],b=nr,type=\'anchor\')); continue\n        '
B="    ties={}\n    for q in sel:                                                               # fins bolted to the cliff behind them\n        if q.get('tie'): ties.setdefault(q['id'].rsplit('.',1)[0],[]).append(q)\n    for nm,qs in ties.items():\n        q=max(qs,key=lambda q:q['c'][1]); a=math.radians(q['yaw']); tx,tz=math.cos(a),-math.sin(a); L,H,D=q['size']; hi=q['c'][1]+H/2-.6; out.append(dict(id=f'cliff.{nm}',kind='ground',mat='rock',mid=[q['c'][0]-tx*(L/2+3.),(hi-262)/2,q['c'][2]-tz*(L/2+3.)],size=[8.,hi+262,5.],yaw=q['yaw'])); J+=[dict(a=p['id'],b=f'cliff.{nm}',type='pin') for p in qs]\n"
t=open("teststand.py").read()
if "peg." not in t:
    assert "if k in('x-haunch'" in t; t=t.replace("if k in('x-haunch'",A+"if k in('x-haunch'",1)
    m=re.search(r"    for q in sel:\n        i=SP\(q\['id'\]\)\n        if i\[0\] in LV",t); assert m; t=t[:m.start()]+B+t[m.start():]; open("teststand.py","w").write(t)

t=open("teststand.py").read(); t=t.replace("else y+.4","else y-.4"); open("teststand.py","w").write(t)      # the top street sits in a notch cut in the ledge, not held by its edge

t=open("teststand.py").read(); a="if i[0] in LV and k=='slab' and i[-1] in('floor','top')"
if a in t: open("teststand.py","w").write(t.replace(a,"if i[0] in LV and not i[0].startswith('d_') and k=='slab' and i[-1] in('floor','top')"))      # the under city's stacks stand on their own feet, free to settle beside the rock
