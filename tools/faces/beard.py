"""Rail-King's beard and chin braid, in head-local millimetres."""
import numpy as np

from cards import unit
from short import Locks
from strands import FULL, BODY, FINE, LOOSE, BABY, STRAY, FILL
from tied import plait, spine, PLAIT, CORD

MOUSTACHE = -3
LENGTH = 260
GATHER = 19
DEPTH = 14


def chain(chin):
    drop = np.linspace(0, GATHER + LENGTH + 39, 8)
    joints = np.stack([np.zeros_like(drop), chin[1] - drop, np.full_like(drop, DEPTH)], 1)
    return drop, joints, np.linspace(20, 6, len(drop))


def braid(locks, chin, root):
    """Carry the existing three-way weave down a vertical axis below the jaw."""
    origin = np.array([0., chin[1] - GATHER, DEPTH])
    knot = dict(centre=origin, plait=LENGTH, width=40, depth=36)
    pieces = []
    weave = Locks(pieces, locks.used, locks.tree, locks.rng)
    plait(knot, locks.rng, weave.append, weave.ribbon, pieces)
    for strip in pieces:
        cols, play, far, _ = strip['across'][0]
        rows = strip['many'][0,1]
        p = strip['pos'].reshape(rows, cols, 3)
        d = origin[1] - p[:,:,1]
        k = strip['kind'][0,0]
        # Replace the knot's flared shoulders with the gathering chin hairs.
        if k != FILL and d.min() < -12:
            continue
        p[:,:,2] += DEPTH - spine(knot, d)[:,:,2]
        if k == FILL:
            if d.min() < 0:
                p[:,:,2] -= np.interp(d, [-36,-18,0,16], [26,17,4,0])
            play, far = 3, 4
        elif k == CORD:
            # The recessed material also makes a dark, opaque wrap.
            strip['kind'][:] = [FILL, 0]
            strip['uv'][:,1] = .77
            p[:,:,1] = origin[1]-LENGTH-2.2*(d-LENGTH)
            p[:,:,[0,2]] = (p[:,:,[0,2]]-[0,DEPTH])*1.34+[0,DEPTH]
        elif rows == 97:
            play = 3 if play else 0
            far = 0
            strip['kind'][:,1] = .25+.75*strip['kind'][:,1]
        elif d.min() > LENGTH-5:
            p[:,:,1] = origin[1]-LENGTH-.84*(d-LENGTH)
        strip['tan'] = unit(np.gradient(p,axis=0)).reshape(-1,3)
        strip['across'][0] = [cols,play,far,PLAIT]
        strip['root'] = np.full(rows*cols,root)
        locks.strips.append(strip)


def face(P, T):
    """Unroll the front of the jaw to sample roots even on the sideburns."""
    from mesh import raster
    from scipy.ndimage import distance_transform_edt, map_coordinates
    x, y, z = P.T
    a = np.arctan2(x, z + 65)
    tri = T[np.all(abs(a[T]) < 2.1, axis=1)]
    xy = np.stack([400 + 200*a, 540 + 4*y], 1)
    _, _, r = raster(xy, np.hypot(x, z + 65), tri, 800, 640)
    r = r[tuple(distance_transform_edt(r < 0, return_distances=False, return_indices=True))]

    def sample(angle, height):
        angle, height = np.broadcast_arrays(angle, height)
        dist = map_coordinates(r, [539.5 + 4*height.ravel(), 399.5 + 200*angle.ravel()],
                               order=1, mode='nearest').reshape(angle.shape)
        return np.stack([dist*np.sin(angle), height, dist*np.cos(angle)-65], -1)
    return sample


def grow(strips, P, T, used, tree, lip):
    from scipy.interpolate import PchipInterpolator
    rng = np.random.default_rng(425)
    rand = rng.uniform
    locks = Locks(strips, used, tree, rng)
    seam, nose, chin = lip[13], lip[2], lip[152]
    root = used[tree.query(chin)[1]]
    braid(locks, chin, root)
    skin = face(P, T)
    # The inner upper lip defines the opening, including its downturn at each corner.
    edge = lip[[61,78,191,80,81,82,13,312,311,310,415,308,291]]
    edge = edge[np.argsort(edge[:,0])]
    mouth = lambda x: np.interp(x, edge[:,0], edge[:,1])
    rim = (edge[-1,0]-edge[0,0])/2
    jaw = chin[1]
    mid = seam[1]
    upper = PchipInterpolator([0,.15,.29,.44,.67,.89,1.08,1.23,1.42],
        [lip[17,1]-1, lip[17,1]-5, mid-10, mid-1, mid+6, mid+12, mid+29, mid+49, mid+57])
    lower = PchipInterpolator([0,.32,.65,.92,1.2,1.42],
        [jaw+9,jaw+10,jaw+18,jaw+26,jaw+36,jaw+46])

    def guide(a, v, loft):
        # Follow the cheek, then roll around the jaw to the three shoulders.
        u = abs(a)
        high, low = upper(u), lower(u)
        f = np.minimum(v/.53, 1)
        along = a * (1-.065*f**2)
        n = np.stack([np.sin(along), 0*v, np.cos(along)], -1)
        q = skin(along, high+(low-high)*f)
        height = (16-7*np.minimum(u,1)) * np.sin(np.maximum(f,0)*1.57) * loft
        q += n*height[...,None]
        g = np.maximum((v-.53)/.47,0)
        b = a * 1.83
        end = np.stack([19*np.sin(b), jaw-GATHER+u*22,
                        DEPTH+17*np.cos(b)], -1)
        # Higher locks at the ears finish behind the jaw.
        out = np.clip((u-.58)/.77,0,1)
        end[...,0] += np.sign(a)*out*20
        end[...,1] += out*34
        end[...,2] -= out*26
        q += (end-q)*(g*g*(2-g))[...,None]
        q[...,1] -= (28-11*u)*g*(1-g)
        q += n*(np.sin(g*np.pi)*(7*loft))[...,None]
        return q, n

    # A recessed lining underneath the textured locks.
    a,v = np.meshgrid(np.linspace(-1.32,1.32,41), np.linspace(.13,.99,13))
    q,n = guide(a,v,.58)
    locks.append(q,n,.88,FILL,2,4,fade=np.clip((v-.19)*4.5,0,1),shade=.27)

    t = np.linspace(0,1,7)

    def curl(line, n, strength):
        phase = rand(0,6.28)
        wave = phase + rand(6,13)*t
        across = np.cross(n,[0,1,0])
        return line + ((np.sin(wave)[:,None]*across + .46*np.cos(wave)[:,None]*n)
                       * (strength*np.minimum(1,4*t))[:,None])

    def lock(line,n,width,kind,shade,play,far,edge=False):
        width = width if kind == STRAY else width*(1-.74*t**2)
        if edge:  # where the beard begins there are single points of hair, not the ends of ribbons
            width = width * np.minimum(1, .22 + 1.7*t)
        locks.ribbon(line,n,width,kind,play,far,shade=shade)

        if kind == STRAY:
            # Keep the grey fibres out of the shader's warm, wet tip tint.
            strips[-1]['uv'][:,1] *= .37

    for j in range(1000):
        a = rand(-1.36,1.36)
        v0 = rand(-.06,.49)
        if j%5 == 0:
            v0 = rand(-.077,.06)
        u = abs(a)
        length = rand(.39,.62)
        if j%10 == 0:
            # Leave a second layer of long locks over the gather at distance.
            if j%20 == 0:
                v0 = .35 + .12*np.sin(j)
            length = max(length,.58)
        v = v0 + t * length
        v = v0 + (v-v0)*min(1, (1.03-v0)/(v[-1]-v0))
        spread = rand(-.11,.11)
        line,n = guide(np.clip(a+t*spread,-1.38,1.38),v,rand(.76,1.24))
        # Each strip starts on the fitted skin even inside the volume.
        anchor = skin(a, line[0,1])
        line += (anchor-line[0])*(1-t[:,None])**4
        line = curl(line,n,rand(.8,2.05))
        silver = np.clip((.49-u)*3.4,0,1)
        shade = rng.beta(.7+2.8*silver,2.6-1.95*silver)
        if j%4 == 3:
            lock(line,n,rand(.14,.28),STRAY,max(shade,rand(.3,1)),0,0)
        else:
            kind = BABY if v0 < -.03 else [BODY,FULL,FINE][j%4]
            lock(line,n,rand(8,15),kind,shade,3 if j%4 != 2 else 0,3 if j%10 == 0 else 0,v0 < .12)

    # Loose silver curls break the cheek boundary and soften the sideburns.
    for j in range(240):
        a = (-1)**j * rand(.47,1.38)
        v = rand(-.16,.03) + rand(.21,.38)*t
        line,n = guide(a*(1-.065*t),v,rand(.9,1.28))
        line += n*(rand(1.5,4)*np.sin(np.pi*t))[:,None]
        line = curl(line,n,rand(.74,1.67))
        if j%3:
            lock(line,n,rand(.15,.25),STRAY,rand(.42,.98),0,0)
        else:
            lock(line,n,rand(6,10),BABY,rand(.22,.92),3 if (j//3)%4<2 else 0,0,True)

    # Sweep out from the philtrum and turn down just outside each commissure.
    from mesh import raster
    from scipy.ndimage import map_coordinates
    _, _, depth = raster(P[:,:2]*4 + [200,520],P[:,2],T,400,560)
    for j in range(340):
        side = (-1)**j
        f = (j//2 + rand(0,1))/170
        x0 = f*rim
        height = nose[1]-rand(1.5,7)-f*5
        span = rand(10,17)*np.minimum(f*4,1) + rand(-1.6,1.6)
        x = side*(x0+span*(1-(1-t)**1.8))+seam[0]
        past = np.maximum(abs(x-seam[0])-rim,0)
        y = height + t*(mouth(x)+rand(-2,1)-height) - past*rand(1.2,1.62)*t
        # Beyond the corners the fall continues in front of the cheek, even
        # when the projected tip has passed outside the narrowing jaw.
        z = map_coordinates(depth,[519.5+4*np.maximum(y,mid+3),199.5+4*x],
                            order=1,mode='nearest')
        z = np.maximum(z, lip[0,2]- .014*x*x - 4)
        line = np.stack([x,y,z],1)
        # Arch over the vermilion rather than diving into the lip slit.
        cover = np.clip(1-past/10,0,1)
        line[:,2] = np.maximum(z,lip[0,2]-.018*x*x)*cover + z*(1-cover)
        line[:,2] += rand(6,11)*np.sin(2.68*t)
        line[:,2] += (z[0]-line[0,2])*(1-t)**3
        n = unit(np.stack([x/65,-.26*t,np.ones_like(t)],1))
        line = curl(line,n,rand(.33,1.08))
        kind = (FULL,BODY,FINE,STRAY)[(j//2)%4]
        lock(line,n,rand(.15,.24) if kind==STRAY else rand(7,12),kind,
             rng.beta(.75,2.8),3 if j%8 < 4 else 0,3 if j%12 < 2 else 0)
        p = strips[-1]['pos']
        # Keep the same width in all three meshes at the lip slit.
        strips[-1]['across'][0][3] = MOUSTACHE
        beyond = np.maximum(edge[0,0]-p[:,0],p[:,0]-edge[-1,0])
        p[:,1] = np.maximum(p[:,1],mouth(p[:,0])+1.1 - 1.7*np.maximum(0,beyond-1))
        strips[-1]['tan'] = unit(np.gradient(p.reshape(-1,2,3),axis=0)).reshape(-1,3)

    # Gather from beneath the chin over the start of the weave.
    for j in range(120):
        a = j*2.39996
        b = a + rand(-.64,.64)*t
        n = np.stack([np.sin(b),0*t,np.cos(b)],1)
        line = n*(rand(28,36)-16*t)[:,None]+[0,jaw+10,DEPTH]
        line[:,1] -= t*rand(37,54)
        line[:,2] -= 14*(1-t)**2
        line = curl(line,n,1.04)
        lock(line,n,rand(12,18),BODY,rng.beta(2,.9),3 if j%2==0 else 0,3 if j%5==0 else 0)
        strips[-1]['across'][0][3] = PLAIT
        strips[-1]['root'] = np.full(14,root)
