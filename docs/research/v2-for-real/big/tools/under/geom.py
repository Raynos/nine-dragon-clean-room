"""where pieces stand, in the frame of the first one named: geom.py prefix prefix ..."""
import sys,math; import teststand as T
S=[q for q in T.PC if any(q['id'].startswith(p) for p in sys.argv[1:])]; o=S[0]; a=math.radians(o['yaw']); c,s=math.cos(a),math.sin(a)
for q in S: dx,dz=q['c'][0]-o['c'][0],q['c'][2]-o['c'][2]; print(q['id'].ljust(26),q['kind'].ljust(8),'along',round(dx*c-dz*s,2),'side',round(dx*s+dz*c,2),'y',round(q['c'][1]-q['size'][1]/2,2),'to',round(q['c'][1]+q['size'][1]/2,2),'size',[round(v,2) for v in q['size']],'turn',round((q['yaw']-o['yaw'])%180,1),q['on'][:3])
