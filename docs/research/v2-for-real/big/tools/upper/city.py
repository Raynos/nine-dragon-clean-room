"""The whole city: the skeleton, the band round 0 m, the under city, the upper city, then the towers. Import this to get everything."""
import os
from kit import *
import skeleton
HERE=os.path.dirname(os.path.abspath(__file__)); have=lambda f:os.path.exists(f'{HERE}/{f}.py'); only=os.environ.get('CITY','').split(',') if os.environ.get('CITY') else ['band','under','upper']
for f,stand in (('band',None),('under','fill_under'),('upper','fill_upper'),('newtower',None)):
    if f in only:
        m=f if have(f) else stand
        if m and have(m): __import__(m)
skeleton.finish()
