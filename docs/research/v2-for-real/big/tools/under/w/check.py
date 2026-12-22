"""Does each file keep to its own ground?   python3 check.py [under|upper|band]   (runs on pieces.json and fixed.json, so run scene.py first)
It reports: names that do not exist, chains that do not end in rock, pieces past the cube, pieces in kept space, roofs over a cap, pieces in someone else's half."""
import json, sys, math, collections, os
HERE=os.path.dirname(os.path.abspath(__file__)); P=json.load(open(HERE+'/pieces.json')); F=json.load(open(HERE+'/fixed.json')); ID={q['id'] for q in P}; who=sys.argv[1:] or ['skeleton','band','under','upper']
KITCHEN=(-205,-130,-27,27)                               # x and z edges: here the under city may rise past 0, round the railway
def pts(q):
    a=math.radians(q['yaw']); c,s=math.cos(a),math.sin(a); L,H,D=q['size']; return [(q['c'][0]+u*L/2*.94*c+v*D/2*.94*s,q['c'][1]+h*H/2*.96,q['c'][2]-u*L/2*.94*s+v*D/2*.94*c) for u in (-1,0,1) for v in (-1,0,1) for h in (-1,0,1)]
ok={q['id'] for q in P if 'rock' in q['on']}; more=True
while more: new={q['id'] for q in P if q['id'] not in ok and any(o in ok for o in q['on'])}; ok|=new; more=bool(new)
for w in who:
    Q=[q for q in P if q.get('own')==w]; bad=collections.defaultdict(list)
    for q in Q:
        n=q['id']; X=pts(q); top=q['c'][1]+q['size'][1]/2; bot=q['c'][1]-q['size'][1]/2
        for o in q['on']:
            if o!='rock' and o not in ID: bad['names a support that does not exist'].append((n,o))
        if n not in ok: bad['no chain down to rock'].append(n)
        if max(max(abs(v) for v in p) for p in X)>251 and q['kind']!='foundation' : bad['past the cube'].append(n)
        if w=='skeleton': continue
        for nm,x0,x1,y0,y1,z0,z1 in F['keep']:
            if any(x0<p[0]<x1 and y0+.3<p[1]<y1-.3 and z0<p[2]<z1 for p in X): bad['in kept space'].append((n,nm)); break
        for nm,cx,cz,hw,hd,yw,b0,b1 in F['keepo']:
            a=math.radians(yw); c,s=math.cos(a),math.sin(a)
            if any(b0+.3<p[1]<b1-.3 and abs((p[0]-cx)*c-(p[2]-cz)*s)<hw-.2 and abs((p[0]-cx)*s+(p[2]-cz)*c)<hd-.2 for p in X): bad['in kept space'].append((n,nm)); break
        for nm,x0,x1,z0,z1,t in F['caps']:
            if any(x0<p[0]<x1 and z0<p[2]<z1 for p in X) and -186<top and t+.5<top<-60: bad['over a height cap'].append((n,nm)); break
        kit=KITCHEN[0]<q['c'][0]<KITCHEN[1] and KITCHEN[2]<q['c'][2]<KITCHEN[3]
        if w=='under' and top>1 and not kit: bad['under city above 0 m'].append(n)
        if w=='upper' and bot<-1.5: bad['upper city below 0 m'].append(n)
    print(f'{w}: {len(Q)} pieces;',' | '.join(f'{k}: {len(v)} {v[:3]}' for k,v in bad.items()) or 'all clear')
