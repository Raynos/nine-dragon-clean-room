"""every group of mine, one list a line. python3 tall.py [letters]"""
import os,sys; os.environ['SOLID']='1'
if len(sys.argv)>2: os.environ['LOAD']=sys.argv[2]
import mytest as M
L=dict(B=["u.bridge*,u.stall*","u.gate*","u.studio"],
 W=["u.v*","u.vplank*,u.vpath*","u.carp,u.carphall,u.carpden*","u.beach","u.beachwall,u.beach.ledge*","u.laststair,u.switchhouse","u.engine*","u.ledge*","u.lastdoor*,u.shed*","u.anchor"],
 E=["u.rich*,u.engine7,u.engine8,u.engine9,u.engine10,u.gap*","u.kite*,u.enginehouse,u.engine4","u.tall*","u.yard*","u.kr*","u.gardenA,u.teahouse,u.gardenstair","u.footbridge*,u.gardenstair,u.gardenA,u.lastlawn","u.cloudbridge,u.richA,u.gardenA","u.villa*","u.mover","u.bridgehead"],
 N=["u.new"], H=["u.white*"], G=["u.gold*","u.tower*,u.fan*,u.kite*,u.eng*"], D=["u.W*","u.E*"], C=["u.carp,u.carphall,u.carpden*","u.ledge*","u.beachwall,u.beach.ledge*"])
print('LOAD',os.environ.get('LOAD','1'),flush=True)
for q in (sys.argv[1] if len(sys.argv)>1 else 'BWEN'):
    for n in L[q]:
        try: M.run(n)
        except Exception as e: print('== ',n,'ERROR',repr(e)[:200],flush=True)
