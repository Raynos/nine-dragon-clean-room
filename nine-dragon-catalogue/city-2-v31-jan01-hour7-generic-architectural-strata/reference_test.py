"""Independent source-free CPU scalar mirror and deterministic property tests.
These tests validate parameter arithmetic only; they do not compile or render WGSL.
"""
import math
import random
import unittest
from dataclasses import dataclass
Vec3=tuple[float,float,float]
def clamp(x,a,b):return max(a,min(b,x))
def smooth(a,b,x):
    assert a<b
    t=clamp((x-a)/(b-a),0.0,1.0)
    return t*t*(3-2*t)
def mix(a,b,t):
    if isinstance(a,tuple):return tuple(mix(x,y,t)for x,y in zip(a,b))
    return a+(b-a)*t
def band(v,lo,hi,f):
    f=max(.001,f)
    return smooth(lo-f,lo+f,v)*(1-smooth(hi-f,hi+f,v))
def tint(v):return tuple(clamp(x,.05,3.0)for x in v)
def scale(v,s):return tuple(x*s for x in v)
@dataclass(frozen=True)
class Style:
    wall:Vec3=(1.,1.,1.)
    plinth:Vec3=(1.,1.,1.)
    crown:Vec3=(1.,1.,1.)
    center:Vec3=(1.,1.,1.)
    perimeter:Vec3=(1.,1.,1.)
    bays:float=3.
    upper:float=.80
    lower:float=.20
    border:float=.15
    relief:float=0.
def wall(uv,foot,s):
    u,v=(clamp(x,0,1)for x in uv)
    fx,fy=(clamp(x,.002,2)for x in foot)
    low=clamp(s.lower,.08,.40);high=clamp(s.upper,.60,.94)
    assert low<high
    p=1-smooth(low-fy,low+fy,v);c=smooth(high-fy,high+fy,v)
    normalizer=max(1,p+c);p,c=p/normalizer,c/normalizer;mid=max(0,1-p-c)
    assert abs(p+c+mid-1)<1e-12
    fine=1-smooth(.05,.18,fy)
    rb=band(v,low-.022,low+.014,fy)*fine;rc=band(v,high-.038,high+.012,fy)*fine
    n=clamp(math.floor(s.bays+.5),1,12);phase=u*n-math.floor(u*n)-.5
    vis=1-smooth(.15,.42,fx*n)
    inside=band(phase,-.31,.15,fx*n)*vis;edge=smooth(.31,.47,abs(phase))*vis
    strength=clamp(s.relief,0,1)
    tier=tuple(a*mid+b*p+d*c for a,b,d in zip(tint(s.wall),tint(s.plinth),tint(s.crown)))
    shadow=1-clamp(strength*(inside*.28+rb*.20+rc*.27),0,.60)
    highlight=1+edge*strength*.15
    return scale(tier,shadow*highlight)
def roof(uv,foot,s):
    u,v=(clamp(x,0,1)for x in uv)
    d=min(u,1-u,v,1-v);f=clamp(max(foot),.002,2)
    border=clamp(s.border,.05,.40);rim=1-smooth(border-f,border+f,d)
    ledge=band(d,border-.015,border+.025,f)*(1-smooth(.04,.18,f))
    interior=smooth(border+.03-f,border+.03+f,d)
    axis=(1-smooth(.10,.22,abs(u-.5)))*(1-smooth(.04,.18,f))
    strength=clamp(s.relief,0,1);raw=mix(tint(s.center),tint(s.perimeter),rim)
    return scale(raw,(1+ledge*strength*.18)*(1-axis*interior*strength*.21))
class Tests(unittest.TestCase):
    def test_neutral_style_identity(self):
        for u in [-4,0,.1,.5,1,7]:
            for v in [-4,0,.1,.5,1,7]:
                for f in [(-1,-10),(.01,.03),(.4,.4),(100,50)]:
                    self.assertTrue(all(abs(x-1)<1e-12 for x in wall((u,v),f,Style())))
                    self.assertEqual(roof((u,v),f,Style()),(1.,1.,1.))
    def test_far_alias_extinction(self):
        s=Style(wall=(.9,.8,.7),plinth=(.6,.7,.8),crown=(1.2,1.1,1.),center=(.6,.8,.7),perimeter=(1.2,.8,.6),relief=1)
        neutral_relief=Style(**{**s.__dict__,'relief':0})
        for uv in [(x/20,y/20)for x in range(21)for y in range(21)]:
            for f in [(.42,.18),(.8,.8),(2,2)]:
                self.assertEqual(wall(uv,f,s),wall(uv,f,neutral_relief))
                self.assertEqual(roof(uv,f,s),roof(uv,f,neutral_relief))
    def test_bounds_and_finite_outputs(self):
        rng=random.Random(991)
        for _ in range(2500):
            t=lambda:tuple(rng.uniform(-100,100)for _ in range(3))
            s=Style(t(),t(),t(),t(),t(),*(rng.uniform(-100,100)for _ in range(5)))
            uv=tuple(rng.uniform(-100,100)for _ in range(2));foot=tuple(rng.uniform(-100,100)for _ in range(2))
            for v in (wall(uv,foot,s),roof(uv,foot,s)):
                self.assertTrue(all(math.isfinite(x)and .01<=x<=4.0 for x in v),v)
    def test_near_relief_and_tier_separation(self):
        s=Style(wall=(1.,.8,.5),plinth=(.5,.5,.5),crown=(1.5,1.3,1.1),relief=1)
        self.assertNotEqual(wall((.15,.5),(.005,.005),s),wall((.31,.5),(.005,.005),s))
        self.assertEqual(wall((.5,.04),(.005,.005),Style(**{**s.__dict__,'relief':0})),s.plinth)
        self.assertEqual(wall((.5,.96),(.005,.005),Style(**{**s.__dict__,'relief':0})),s.crown)
if __name__=='__main__':unittest.main(verbosity=2)
