import re
s=open('ground.py').read()
s=s.replace('''FLOOR=-240.; UPPER=-186.; LIP=8.                         # lower river bed; the bed above the falls; the falls are at z = LIP''','''FLOOR=-186.; SLOT=-240.; PIT=-246.; BED=-190.            # valley floor; bed of the buried lower river; floor of the shaft under the Lantern; bed of the open upper river
LANTERN=(2.,4.); SHAFT=32.                               # middle of the main tower, and the radius that is open rock under it''')
s=s.replace("W=[-150.,-75.,0.,75.,150.,200.],E=[-130.,-60.,0.,80.,145.,205.]","W=[-140.,-70.,0.,75.,150.,200.],E=[-126.,-58.,0.,80.,145.,205.]")
s=s.replace('''"""The ground of the one city.''','''"""The ground of the one city (frozen skeleton).''')
i=s.index('FEET=dict('); j=s.index('def smooth(')
s=s[:i]+'''FEET=dict(
 W=[(-560,-1100,4,10,18,80,150,230),(-330,-800,4,10,18,80,150,230),(-190,-520,4,10,18,70,130,200),(-110,-350,3,8,15,60,112,165),(-80,-268,3,8,14,56,106,152),(-72,-226,2,7,13,56,106,150),(-70,-186,2,7,13,58,106,150),(-70,-146,2,7,13,58,104,148),(-70,-106,2,7,13,60,104,148),(-72,-74,3,9,16,64,108,150),
    (-82,-44,6,22,42,88,130,168),(-94,-12,8,32,60,102,142,178),(-116,24,8,32,60,100,138,172),(-154,62,5,20,44,78,108,136),(-184,100,2,8,18,44,64,90),(-198,142,2,7,15,38,54,74),(-204,190,2,7,15,36,50,70),(-206,250,2,7,15,38,54,74),(-202,340,4,14,28,60,90,130),(-214,460,5,20,42,84,124,170),(-300,640,5,20,42,84,124,170),(-440,900,5,20,42,84,124,170)],
 S=[(-290,900,4,20,60),(-160,640,4,20,50),(-84,460,3,12,24),(-64,330,2,8,15),(-59,250,2,7,14),(-58,190,2,7,14),(-54,158,2,7,14),(-40,134,2,6,12),(-16,121,1,4,9),(16,121,1,4,9),(40,134,2,6,12),(54,158,2,7,14),(58,190,2,7,14),(59,250,2,7,14),(66,330,2,8,15),(90,460,3,12,24),(170,640,4,20,50),(310,900,4,20,60)],
 E=[(500,900,5,20,40,84,120,170),(350,640,5,20,40,84,120,170),(256,460,5,18,38,80,116,165),(212,340,3,12,26,58,86,130),(204,250,2,6,13,34,48,70),(203,190,2,6,13,32,46,66),(199,142,2,6,13,32,46,66),(186,98,2,7,16,40,58,84),(154,60,5,18,40,74,104,132),(116,22,7,29,58,98,136,170),(94,-14,7,29,58,100,140,176),(82,-46,5,20,40,86,128,166),(72,-74,3,8,15,62,106,150),(70,-106,2,6,12,56,102,178),(70,-146,2,6,12,56,96,190),(70,-186,2,6,12,56,96,190),(72,-226,2,6,12,54,96,190),(80,-268,3,8,14,56,106,152),(110,-350,3,8,15,60,112,165),(190,-520,4,10,18,70,130,200),(330,-800,4,10,18,80,150,230),(560,-1100,4,10,18,80,150,230)])
# the river. It runs open at -186 down the west side of the gorge, falls 54 m beside the Lantern, and is gone: the slot it falls into is roofed over by a street
RIVER=[(-46,-206),(-46,-176),(-47,-120),(-50,-80),(-62,-44),(-76,-16),(-80,6)]; RIVW=8.                # line of the open river, half width
GORGE=[(-80,12),(-80,40),(-74,75),(-62,108),(-62,130),(-76,160),(-100,200),(-122,252)]; GW=14.          # line of the buried lower river, half width: 28 m wall to wall, straight up
MOUTH=46.                                                                                               # the slot is open to the sky from the fall (z = 12) to here; south of it the street deck begins
STAIRW=6.                                                                                               # a stair cut in the west wall of the slot goes down from the gate at the lip
'''+s[j:]
s=s.replace('''def bed(x,z): return np.where((np.asarray(z)<LIP)&(np.abs(np.asarray(x))<190),UPPER,FLOOR)       # the river runs high in the gorge and falls beside the Lantern
''','''def _line(P,x,z):
    """how far along line P the nearest point is, and how far to its left (negative: right)"""
    P=np.array(P,float); best=np.full(x.shape,1e9); u=np.zeros(x.shape); side=np.zeros(x.shape); L=0.
    for a,b in zip(P,P[1:]):
        t=b-a; l=np.hypot(*t); t=t/l; q=np.clip((x-a[0])*t[0]+(z-a[1])*t[1],0,l); dx,dz=x-a[0]-t[0]*q,z-a[1]-t[1]*q; r=np.hypot(dx,dz); m=r<best; best=np.where(m,r,best); u=np.where(m,L+q,u); side=np.where(m,np.sign(dx*-t[1]+dz*t[0])*r,side); L+=l
    return best,u,side
def carve(x,z,G):
    """what is cut below the valley floor"""
    r,u,_=_line(RIVER,x,z); G=np.where((r<RIVW)&(G<=FLOOR+.5)&(z<12.5),BED,G)
    r,u,side=_line(GORGE,x,z); inn=(z>=11.5); w=inn&(side>=GW)&(side<GW+STAIRW)&(u<66)&(r<GW+STAIRW+.01); G=np.where(w&(G<=FLOOR+.5),np.clip(FLOOR-(u-4)*54/58,SLOT,FLOOR),G); G=np.where(inn&(r<GW),SLOT,G)
    return np.where(np.hypot(x-LANTERN[0],z-LANTERN[1])<SHAFT,PIT,G)
''')
s=s.replace("G=np.maximum(G,bed(x,z)); return G.reshape(sh)","G=carve(x,z,G); return G.reshape(sh)")
open('ground.py','w').write(s)
