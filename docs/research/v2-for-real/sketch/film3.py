# Camera paths for the film. Eye height 1.7 m over the street line, 52 degree lens, 24 frames a second.
import numpy as np, math
FPS=24
def smooth(u): return u*u*(3-2*u)
def spline(keys,t):                                      # keys: (time, value...), monotone-ish cubic through the points
    K=np.array(keys,float); tt=K[:,0]; P=K[:,1:]; i=int(np.clip(np.searchsorted(tt,t,side='right')-1,0,len(tt)-2)); h=tt[i+1]-tt[i]; u=np.clip((t-tt[i])/h,0,1)
    def m(j):
        if j==0: return np.zeros(P.shape[1])
        if j==len(tt)-1: return np.zeros(P.shape[1])
        a=(P[j]-P[j-1])/(tt[j]-tt[j-1]); b=(P[j+1]-P[j])/(tt[j+1]-tt[j]); return np.where(a*b>0,2*a*b/(a+b+1e-12),0)
    a,b=P[i],P[i+1]; return (2*u**3-3*u**2+1)*a+(u**3-2*u**2+u)*h*m(i)+(-2*u**3+3*u**2)*b+(u**3-u**2)*h*m(i+1)
# each leg: length in seconds, eye keys (t,x,floor y,z), look keys (t,x,y,z), caption, fog
LEGS=[
 ('Arriving in Dragon Gate Square',21,[(0,108.5,250,-16),(2.2,103,250,-25),(4.2,94,250,-31.5),(7.5,75,250,-32),(10.3,57,250,-32),(12,48,250,-28.5),(13.2,44,250,-23.0),(17,43.2,250,-23.0),(21,42.5,250,-25)],
   [(0,98,251.7,-34),(2.2,84,252.5,-36),(4.2,64,252.6,-33),(7.5,30,255,-34),(9.6,18,255,-34),(11.6,38,250,-2),(13.4,45,246,8),(15.0,53,248,14),(16.4,40,256,14),(18.2,18,256,-33),(19.6,44,264,-60),(21,57,273,-68)],330),
 ('Down the Eighteen Steps',19.5,[(0,-42,250,3),(1.8,-45,250,12),(6.6,-49.2,239.9,45),(10.2,-52,229.75,79),(11.6,-51,229.75,92),(16.4,-37.6,211.8,151),(17.8,-35.8,210,164),(19.5,-35.4,210,169)],
   [(0,-47,247,25),(1.8,-48.5,244,40),(6.6,-51,237,75),(9.0,-51,241,100),(10.6,-60,240,96),(12.4,-46,224,122),(15.4,-37,214,168),(16.4,-36,212,176),(18.6,-43,225,120),(19.5,-43,227,120)],330),
 ('Gauge Yard, the lowest street',7.5,[(0,-86,190,190),(3.8,-74,190,193),(7.5,-64,190,195)],
   [(0,-58,197,184),(2.0,-55,200,182),(3.8,-55,206,181),(5.3,-50,214,184),(6.6,-34,203,190),(7.5,-24,197,190)],330),
 ('The whole city from the south railway',11,[(0,86,262.2,218.1),(2,62,262.2,218.1),(9,-24,262.2,218.1),(11,-48,262.2,218.1)],[(0,30,268,60),(5.5,-40,274,40),(11,-105,276,40)],420)]
def look(L):                                             # turn the look points into heading and pitch, always the short way round
    K=[]; py=None
    for t,x,y,z in L[3]:
        e=spline(L[2],t); dx,dy,dz=x-e[0],y-e[1]-1.7,z-e[2]; yaw=math.atan2(dz,dx); 
        if py is not None: yaw=py+(yaw-py+math.pi)%(2*math.pi)-math.pi
        py=yaw; K.append((t,yaw,math.atan2(dy,math.hypot(dx,dz))))
    return K
LK=[look(L) for L in LEGS]
STEPS=[(-50,250),(12,250),(78,229.75),(94,229.75),(158,209.7),(162,210),(250,210)]   # floor along the Steps, by z
def cam(L,t): 
    e=spline(L[2],t)
    if L is LEGS[1]: e[1]=np.mean([np.interp(e[2]+q,*zip(*STEPS)) for q in np.linspace(-3,3,13)])
    yaw,p=spline(LK[LEGS.index(L)],t); return (e[0],e[1]+1.7,e[2],e[0]+math.cos(yaw)*math.cos(p)*10,e[1]+1.7+math.sin(p)*10,e[2]+math.sin(yaw)*math.cos(p)*10,52.,float(L[4]))
def frames():
    out=[]
    for j,L in enumerate(LEGS):
        n=int(L[1]*FPS)
        for i in range(n): out.append((j,)+cam(L,i/FPS))
    return out
if __name__=='__main__':
    F=frames(); print(len(F),'frames',len(F)/FPS,'s')
    for j,L in enumerate(LEGS):
        P=np.array([f[1:4] for f in F if f[0]==j]); D=np.array([f[4:7] for f in F if f[0]==j])-P; v=np.linalg.norm(np.diff(P,axis=0),axis=1)*FPS; y=np.unwrap(np.arctan2(D[:,2],D[:,0])); print(L[0],'path %.0f m, mean %.1f m/s, peak %.1f; fastest turn %.0f deg/s'%(v.sum()/FPS,v.mean(),v.max(),np.degrees(np.abs(np.diff(y))).max()*FPS))
