"""The whole city: the skeleton, the band round 0 m, the under city, the upper city, then the towers. Import this to get everything.
A half that is asked for and missing stops the build: a stand-in (fill_under, fill_upper) comes only with STANDIN=1, so that nobody counts in a city that is not there."""
import os
from kit import *
import skeleton
HERE=os.path.dirname(os.path.abspath(__file__)); have=lambda f:os.path.exists(f'{HERE}/{f}.py'); only=os.environ.get('CITY','').split(',') if os.environ.get('CITY') else ['band','under','upper']
for f,stand in (('band',None),('under','fill_under'),('upper','fill_upper'),('newtower',None)):
    if f in only:
        m=f if have(f) else stand if stand and os.environ.get('STANDIN')=='1' else None
        if not m or not have(m): raise SystemExit(f"city.py: {f}.py is not in {HERE}, and CITY={os.environ.get('CITY') or '(not set, so band,under,upper)'} asks for it. Copy it in, or leave it out of CITY (CITY=none: only the skeleton), or ask for the simple stand-in with STANDIN=1 (under and upper only).")
        __import__(m)
skeleton.finish()
if all(f in only for f in ('band','under','upper')): import companylift; companylift.build()      # mission 7's lift up the gorge stands last: it holds on to roofs and roads of the other parts
