"""where pieces are: centre, and their place along a wall: where.py S id id"""
import sys; import teststand as T; from kit import B
for q in T.PC:
    if q['id'] in sys.argv[2:]: print(q['id'],[round(v,1) for v in q['c']],[round(v,2) for v in q['size']],'yaw',round(q['yaw'],1),'s',round(float(B[sys.argv[1]].near(q['c'][0],q['c'][2])),1),'on',q['on'],'clear',q.get('clear'))
