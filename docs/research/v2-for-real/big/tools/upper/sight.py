"""What does the player at the start really see? Straight lines of sight through every piece, no picture needed."""
import numpy as np, math, json, sys
import city
from kit import *
import skeleton as K
json.dump(dict(keep=KEEP,keepo=KEEPO,caps=CAPS,land=LAND,spans=SPANS,rooms=ROOMS),open('fixed.json','w'),default=float)
json.dump([dict((k,v) for k,v in q.items() if k in('id','kind','c','size','yaw','on','g','dist','arch','tilt','seg','ends','ends3','rise','ay','strong','hinge','anchor','bars','deep','own','cliff','rho','truss','sail','bolts','raw','rawj','tm','peg','tie','pend','cut','links','gap','split','live','street','frame','clear','fix','pin','lean','tin')) for q in P],open('pieces.json','w'),default=float)
Q=[q for q in P if q['kind'] not in ('truss','x-haunch') and not q.get('seg') and not q.get('ends') and not q.get('ends3')]
C=np.array([q['c'] for q in Q]); H=np.array([q['size'] for q in Q])/2; A=np.radians([q['yaw'] for q in Q]); ca,sa=np.cos(A),np.sin(A)
def first(eye,to):
    """what stops the line from eye to a point, and how far short of it"""
    e=np.array(eye,float); d=np.array(to,float)-e; L=np.linalg.norm(d); d/=L; r=e-C; o=np.stack([r[:,0]*ca-r[:,2]*sa,r[:,1],r[:,0]*sa+r[:,2]*ca],1); v=np.stack([d[0]*ca-d[2]*sa,np.full(len(ca),d[1]),d[0]*sa+d[2]*ca],1); v=np.where(abs(v)<1e-9,1e-9,v); t0=(-H-o)/v; t1=(H-o)/v; a=np.minimum(t0,t1).max(1); b=np.maximum(t0,t1).min(1); m=(b>=np.maximum(a,0))&(a>.3); t=np.where(m,a,1e9); i=int(t.argmin()); best=(t[i],Q[i]['id'])
    for s in np.arange(2,L,1.5):
        p=e+d*s
        if max(abs(p[0]),abs(p[2]))<249 and p[1]<float(ground(p[0],p[2]))-.5: 
            if s<best[0]: best=(s,'rock')
            break
    return ('SEEN',None) if best[0]>=L-2.5 else (f'stopped {L-best[0]:.0f} m short by',best[1])
TG={'foot of the fall':[(x,y,12.6) for x in (-90,-80,-70) for y in (-195,-210,-225,-236)],'main tower, inside wall at -72':[(TX+38*math.cos(a),-66,TZ+38*math.sin(a)) for a in np.radians(range(200,341,20))],'main tower, inside wall at -110':[(TX+38*math.cos(a),-104,TZ+38*math.sin(a)) for a in np.radians(range(200,341,20))],
 'main tower, the market at -150':[(TX+18*math.cos(a),-149,TZ+18*math.sin(a)) for a in np.radians(range(180,361,30))],'train over the mouth':[(x,31,-.7) for x in range(-44,50,12)],'crown of the great arch':[(x,90,-52) for x in (-30,-10,10,30)],'the Last Stair, highest roof':[(x,238,-124) for x in (-205,-194,-183)],'four rich towers, roofs':[(147,200,z+13.5) for z in (-104,-142,-180,-218)],
 'New Tower at floor 40':[(120-44*math.cos(a),121,140-44*math.sin(a)) for a in np.radians((0,30,50))],'valley floor west of the main tower':[(x,-185,z) for x in (-60,-50,-40) for z in (55,65,74)],'mouth of the west tower':[(-126+24*math.cos(a),-80,122+24*math.sin(a)) for a in np.radians((150,180,210))]}
for nm,eye in (('the start, on the tongue',K.START),('at the tongue\'s tip',(-11.,1.8,74.1)),('in the square, 8 m back from the drop',(3.,1.75,92.)),('roof of the Red Door block',(K.LUCKY[0],-6.2,K.LUCKY[1]))):
    print('==',nm)
    for t,pts in TG.items():
        r=[first(eye,p) for p in pts]; n=sum(a=='SEEN' for a,_ in r); w=[f'{a} {b}' for a,b in r if a!='SEEN']; print(f'  {t:38s} {n} of {len(pts)}',(max(set(w),key=w.count) if w else ''))
