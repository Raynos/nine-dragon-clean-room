"""Short hair following the surface of a fitted head, in millimetres."""
import numpy as np
from scipy.interpolate import CubicSpline
from scipy.spatial import cKDTree

from cards import grid, unit
from strands import FULL, BODY, FINE, LOOSE, BABY, FILL, STRAY
from tied import MID, polar, scalp


class Locks:
    def __init__(self, strips, used, tree, rng):
        self.strips, self.used, self.tree, self.rng = strips, used, tree, rng

    def append(self, p, n, v, kind, play=0, far=0, fade=1., width=None, shade=None, root=None):
        rows, cols = p.shape[:2]
        uv = np.empty((rows, cols, 2))
        uv[..., 0] = np.linspace(0, 1, cols)[::self.rng.choice([-1, 1])]
        uv[..., 1] = v
        if kind == STRAY:
            uv[..., 0] = (128 + width[:, None] * [-320, 320]) / 255
        if root is None:
            root = self.used[self.tree.query(p if kind == FILL else p[0].mean(0))[1]]
        if shade is None:
            shade = self.rng.beta(.68, .68)
        self.strips.append(dict(many=np.array([[0, rows]]), across=[[cols, play, far, 0]],
            pos=p.reshape(-1, 3), nrm=n.reshape(-1, 3), tan=unit(np.gradient(p, axis=0)).reshape(-1, 3),
            uv=uv.reshape(-1, 2), kind=np.tile([kind, shade], (rows * cols, 1)),
            tri=grid(np.arange(rows) * cols, np.arange(cols)), fade=np.broadcast_to(fade, (rows, cols)).ravel(),
            root=np.broadcast_to(root, (rows, cols)).ravel()))

    def ribbon(self, line, out, width, kind, play=0, far=0, fade=1., cols=2, bend=0., **kw):
        t = np.linspace(0, 1, len(line))
        tangent = unit(np.gradient(line, axis=0))
        side = unit(np.cross(tangent, out))
        out = np.cross(side, tangent)
        if kind == STRAY:
            width = width * (.75 + .25 * np.minimum(t * 5, 1)) * (1 - .96 * t ** 2)
        x = np.linspace(-1, 1, cols)[None, :, None]
        p = line[:, None] + (.5 * np.asarray(width))[..., None, None] * (x * side[:, None] - bend * x ** 2 * out[:, None])
        n = unit(out[:, None] + 2 * bend * x * side[:, None])
        self.append(p, n, t[:, None], kind, play, far, fade, width, **kw)


def grow(strips, person, skin, used, tree):
    rng = np.random.default_rng(person.get('hair_seed', 82))
    locks = Locks(strips, used, tree, rng)
    parted = person['style'] == 'parted'
    bald = person.get('bald')
    crop = person.get('hair_crop', 0)  # clippered, combed forward from the crown
    wave = person.get('hair_wave', 0)  # a hand's breadth long and wavy: how many mm a lock swings to each side
    project = scalp(skin[used])
    h = person['hairline']
    rim = np.array([[0,h,12], [23,h+2,10], [42,h-4,6], [51,42,0], [56,28,-12],
                    [62,15,-29], [64,-21,-46], [65,-20,-51], [65,6,-55],
                    [67,13,-70], [66,8,-86], [63,-12,-92], [55,-50,-97],
                    [42,-60,-108], [22,-60,-118], [0,-60,-120]],float)
    if not parted:
        from shape import EAR
        tip, lobe, back, front = skin[EAR]
        # Work in the radial coordinates of the scalp rather than those of
        # the projecting helix. Leave a narrow tapered point at the temple.
        x = abs(tip[0])-9
        z = tip[2]
        y = tip[1]-1
        rim[5:13] = [[x-4,13,z+41], [x,-16,z+31], [x,-25,z+24],
                     [x,y-8,z+14], [x,y,z], [x,y-7,back[2]-2],
                     [x-2,-20,back[2]-8], [x-11,lobe[1]-3,back[2]-13]]
        rim[13:,1] = [lobe[1]-9,lobe[1]-14,lobe[1]-12]
    rim = np.vstack([rim[:0:-1]*[-1,1,1],rim])
    arc = np.r_[0,np.linalg.norm(np.diff(rim,axis=0),axis=1).cumsum()]
    boundary = CubicSpline(arc/arc[-1], polar(rim-MID), bc_type='periodic')

    def unroll(q):
        a = np.linalg.norm(q, axis=-1)
        x,z = np.moveaxis(unit(q)*np.sin(a)[...,None],-1,0)
        return MID + 90*np.stack([x,np.cos(a),z],-1)

    u = np.linspace(0,1,2049)
    edge = boundary(u)
    border = cKDTree(edge)
    inward = unit(boundary(u,1)[:,::-1]*[1,-1])

    def inset(p):
        q = polar(p-MID)
        d,i = border.query(q)
        depth = d*78*np.sign(((q-edge[i])*inward[i]).sum(-1))
        if not parted:
            x,y,z = np.moveaxis(p,-1,0)
            depth += .72*np.sin(.29*x+.21*z) + .39*np.cos(.58*x+.36*y-.26*z)
        if bald:  # up there nothing grows: [how high the hair reaches at the sides, and at the back]
            x, y, z = np.moveaxis(p, -1, 0)
            back = np.clip((-z - 60) / 60, 0, 1)
            depth = np.minimum(depth, bald[0] + (bald[1] - bald[0]) * back + 2.2 * np.sin(.31 * x + .4) + 1.6 * np.sin(.47 * z) - y)
            if len(bald) > 2:  # [.., and how far forward]
                depth = np.minimum(depth, bald[2] - z + 2.6 * np.sin(.36 * y) + 1.4 * np.sin(.8 * y + 1))
        return depth

    def loft(p):
        x,y,z = np.moveaxis(p,-1,0)
        top = np.clip((y-22)/56,0,1)
        height = 3.9 + top*(person.get('hair_height',10)-3.9)
        if wave:  # full at the sides too, over the ears, and flat again at the nape
            height += (1-top)*np.clip((y+48)/40,0,1)*6*np.clip((-z-18)/30,0,1)
        if parted:
            height *= 1-.77*np.exp(-((x-36)/4.5)**2)*np.clip((z+98)/20,0,1)
        if crop:
            height *= .62
        return height*np.clip((inset(p)+2)/(30 if bald else 16),.05,1)

    # Recess the continuous undercoat beneath the overlapping locks.
    t = np.linspace(0,.997,25)[:,None,None]
    base,n = project(unroll(boundary(np.linspace(0,1,73))[None]*(1-t)))
    d = inset(base)
    locks.append(base+n*(loft(base)*.46+.55)[...,None], n, np.clip((d-3)/(20 if bald else 9),0,1), FILL, 2, 3, shade=.87)

    seeds = MID+90*unit(rng.normal(size=(12000,3)))
    seeds = seeds[inset(seeds)>1][:person.get('hair_many', 2680)]
    # Densely sample the hairline and the two banks of the part.
    edge_seeds = unroll(boundary(rng.random(440)))
    if not parted:
        # Scatter the fine roots across the edge rather than along one curve.
        edge_seeds += rng.normal(0,2.2,edge_seeds.shape)
    if bald:
        edge_seeds = edge_seeds[inset(edge_seeds) > -3]
    if parted:
        part = np.linspace(-90,6,170)
        q = np.stack([np.full_like(part,36),np.interp(part,[-90,-50,6],[92,97,58]),part],1)
        q = project(q)[0]
        q[:,0] = 36+rng.uniform(.4,3,len(q))*rng.choice([-1,1],len(q))
        seeds = np.vstack([seeds,q])
    count = len(seeds)
    p,n = project(np.vstack([seeds,edge_seeds]))
    x,y,z = p.T
    top = np.clip((y-24)/46,0,1)
    front = np.clip((z+119)/55,0,1)
    sweep = top*front*np.clip((72-abs(x))/18,0,1)
    side = np.sign(x-36)
    way = np.stack([side*sweep if parted else -.14*sweep,
                    -1+(1.26 if parted else 1.7)*sweep, -.21+.58*np.clip((-z-88)/50,0,1)-(.03 if parted else 1)*sweep],1)
    if not parted:
        # Follow the sagittal arc from brow to nape. Above each ear the
        # strokes flatten out before curling down behind it.
        turn = np.clip((y+5)/31,0,1)
        way[:,0] = -.09*top + .13*np.tanh(x/35)*front
        way[:,1] = turn*np.clip((z+68)/72,-1,1) - (1-turn)
        way[:,2] = -turn*np.maximum(.68,(y-5)/80) + (1-turn)*np.clip((-z-88)/80,-.1,.55)
    if crop:
        crown = np.clip((-z-96)/14,0,1)
        way[:,2] = np.where(way[:,2]<0,-way[:,2]*(1-1.6*crown),way[:,2])
        way[:,1] = -abs(way[:,1])*np.clip((z+80)/60,.25,1)-.3*(1-top)
    way += rng.normal(0,.12 if crop else .062,p.shape)
    # Bend the strokes around the temples and away from the part.
    tangent = unit(way-n*(way*n).sum(1,keepdims=True))
    cross = unit(np.cross(tangent,n))
    rand = rng.uniform
    length = rand(14,23,len(p)) + top*rand(10,17 if parted else 25,len(p))
    length = np.minimum(length,35 if parted else 45)
    if not parted:
        length = rand(16,23,len(p)) + np.clip((y-15)/43,0,1)*rand(19,24,len(p))
    if crop:
        length *= crop
    if wave:
        length *= 1.38
    length[count:] *= .72
    t = np.linspace(0,1,6)[None,:,None]
    q = p[:,None]+length[:,None,None]*t*tangent[:,None]
    q += cross[:,None]*np.sin(t*np.pi)*rand(-.78,.78,(len(p),1,1))
    if not parted:
        q += cross[:,None]*np.sin(2*np.pi*t)*rand(-1.6,1.6,(len(p),1,1))
    if wave:  # neighbours swing together, so that the locks fall in waves and not as a fur
        phase = (.055*x+.075*y-.06*z+.9*np.sin(.045*x-.03*z))[:,None,None]
        q += cross[:,None]*(np.sin(phase+t*4.6)-np.sin(phase))*wave*np.clip(length/30,.3,1.2)[:,None,None]
    if parted:
        q[:,:,0] = np.where((sweep>.55)[:,None],36+side[:,None]*np.maximum(.65,side[:,None]*(q[:,:,0]-36)),q[:,:,0])
    q,n = project(q)
    lift = rand(.8,1.12,(len(p),1))
    lift[count:] *= .54
    if not parted:
        lift[count:] *= .66
    heights = .3+loft(q)*lift*(.44+.56*np.sin(t[:,:,0]*2.6)**.55)
    if wave:  # and rise and fall with it
        heights *= 1+.24*np.cos(phase[:,:,0]+t[:,:,0]*4.6)
        heights += loft(q)*.45*t[:,:,0]**2*(rng.random((len(p),1))<.16)  # a tip here and there stands off
    w = rand(12,21,(len(p),1))*(.8+.28*top[:,None])
    w[count:] *= .58
    a = unit(np.cross(np.gradient(q,axis=1),n))
    across = .5*w[:,:,None]*(1-.85*t**2)
    corners = q[:,:,None]+a[:,:,None]*across[:,:,None]*np.array([-1,1])[None,None,:,None]
    corners, normals = project(corners)
    d = inset(corners)
    corners += normals*(heights[:,:,None]*np.clip((d+1)/7,.05,1))[...,None]
    # The lift at the part adds arc length to the stroke.
    if parted:
        lengths = np.linalg.norm(np.diff(corners.mean(2), axis=1), axis=2)
        trim = np.clip((lengths.sum(1) - 39.98) / np.maximum(lengths[:,-1], .01), 0, .9)
        corners[:,-1] += trim[:,None,None]*(corners[:,-2]-corners[:,-1])
    # Where the strokes part at the crown the lining shows as dark patches: lay locks across them, seen from close by only.
    if not parted:
        dense = project(MID+90*unit(rng.normal(size=(9000,3))))[0]
        dense = dense[inset(dense)>9]
        body = corners[:count,1:4].mean(2)
        reach = cKDTree(np.concatenate([body.reshape(-1,3),(body[:,1:]+body[:,:-1]).reshape(-1,3)/2]))
        bare = dense[reach.query(dense)[0]>6]
        patches = []
        while len(bare):
            spot = bare[0]
            bare = bare[np.linalg.norm(bare-spot,axis=1)>7]
            near = np.argmin(((body[:,1]-spot)**2).sum(1))
            line,out = project(spot+np.linspace(-9,13,6)[:,None]*tangent[near])
            patches.append((line+out*(.3+loft(line)*.8*(.44+.56*np.sin(np.linspace(0,1,6)*2.6)**.55))[:,None],out))
    # Spread the surviving locks evenly over the surface at both distances.
    # Use the centres of the exposed sections so tips leaving the cut do not count.
    centres = q[:,2]
    priority = np.clip((d[:,2].mean(1)+1)/6,0,1)
    priority[count:] *= .72
    order = np.zeros(len(p),int)
    distance = np.full(len(p),1e6)
    # Retain the banks of the part and short strokes along the brow, even
    # where a wider neighbouring lock already covers most of the same area.
    keep = []
    if parted:
        for z0 in np.linspace(-6,-82,12):
            for sign in (-1,1):
                bank = (side==sign) & (np.arange(len(p))<count)
                cost = (z-z0)**2 + (x-36)**2 + np.maximum(60-y,0)**2
                keep.append(np.argmin(np.where(bank,cost,np.inf)))
    for x0 in np.linspace(-51,51,26):
        keep.append(count+np.argmin((x[count:]-x0)**2+np.maximum(-z[count:],0)**2))
    for j in range(1000 if crop else 1150):
        if j < 10 and parted:
            index = keep[j]
        elif 300 <= j < 300+len(keep):
            index = keep[j-300]
        else:
            index = np.argmax(distance*priority)
        order[index] = max(order[index], 2 if j < (240 if crop else 300) else 1)
        delta = centres-centres[index]
        distance = np.minimum(distance,np.einsum('ij,ij->i',delta,delta))
    if not parted:
        # Preserve the taper where the coarse lining cuts across the nape.
        for x0 in np.linspace(-46,46,15):
            cost = (centres[:,0]-x0)**2 + (centres[:,1]+54)**2
            pick = np.argmin(np.where((centres[:,2]<-97)&(order==1),cost,np.inf))
            if order[pick] == 1 and centres[pick,2] < -97:
                order[pick] = 2
    for i in range(len(p)):
        baby = i>=count
        kind = BABY if baby else (FULL,BODY,FULL,FINE,LOOSE)[i%5]
        fade = np.clip((d[i]+(1 if baby else -1))/(6 if baby else 10),0,1)
        if not parted:
            fade = np.clip((d[i]+(4 if baby else -1))/((8 if baby else 14)*(1.8 if bald else 1)),0,1)
        shade = .12+.8*rng.beta(.85,.85)
        if not parted:
            temple = np.clip((abs(x[i])-42)/18,0,1)*front[i]
            shade = np.clip(1.12*shade-.13+.18*temple,.025,.99)
        locks.append(corners[i], normals[i], t[0], kind, 3 if order[i] else 0,
                     3 if order[i]==2 else 0, fade, shade=shade)
    for k,(line,out) in enumerate([] if parted else patches):
        locks.ribbon(line, out, rand(11,16)*(1-.6*np.linspace(0,1,6)**2), (FULL,BODY,FINE)[k%3], shade=.2+.5*rng.random())
    if not parted:
        print('locks laid over bare patches', len(patches))
    for i in range(count,min(count+310,len(p))):
        # Individual fine hairs soften the edge of the cut.
        line = q[i] + n[i]*heights[i,:,None]
        if inset(q[i,-1]) < -4 or (not parted and inset(q[i,0]) < -4):
            continue
        locks.ribbon(line,n[i],rand(.1,.2),STRAY)
        if not parted:
            locks.strips[-1]['uv'][:,1] *= .37


def reduce(p, uv, normal, far, parted=True):
    # Longer chords need clearance on the curve and more overlap between locks.
    if p.shape[1] > 2:
        # Compensate for the longer chords of the reduced undercoat at the nape.
        back = np.clip((-p[:,:,2]-95)/18,0,1)*np.clip((28-p[:,:,1])/28,0,1)
        p += normal.reshape(p.shape)*back[...,None]*(1.35 if far else .35)
        if far and not parted:
            uv[:,1] = np.minimum(1, uv[:,1] + .39*back.ravel())
        return
    v = uv[:,1].reshape(p.shape[:2])
    # With two segments a strongly tapered trapezoid kinks the fibres across
    # the diagonal. Leave the taper to the texture and follow the middle row.
    centre = p.mean(1,keepdims=True)
    direction = unit(p[:,1]-p[:,0])
    side = unit(.4*direction+.6*direction[2])
    radius = np.linalg.norm(p[0,1]-p[0,0]) * (.77 if far else .65)
    p[:] = centre + side[:,None]*np.array([-1,1])[None,:,None]*radius
    outward = unit(normal.reshape(p.shape).mean(1,keepdims=True))
    p += outward * ((1.45 if far else .92)*np.sin(v*2.7)+.18)[...,None]
    uv[:,0] = .5+(uv[:,0]-.5)*(.74 if far else .87)
    uv[:,1] = .05+.94*uv[:,1]
    if parted and p[0,1,1] > 53 and abs(p[0,:,0].mean()-36)<5:
        uv[:,1] = .12+.86*uv[:,1]
    uv[:,3] = .48+.53*(uv[:,3]-.5)
