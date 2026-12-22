import core, numpy as np
def worst(n=400):
    """Turned and tilted boxes set face to face: the patch must be the smaller of the two faces."""
    rng = np.random.default_rng(1); e = []
    for q in range(n):
        yaw = rng.uniform(5, 85); w, h, d = rng.uniform(1, 8, 3); w2, h2, d2 = (w, h, d) if q % 2 else rng.uniform(1, 8, 3); off = core.turn(yaw)@np.array([(w+w2)/2, 0, 0])
        c = core.City(dict(base=-100, pieces=[dict(id='a', kind='wall', mid=[0, 0, 0], size=[w, h, d], yaw=yaw, cell=99), dict(id='b', kind='wall', mid=off.tolist(), size=[w2, h2, d2], yaw=yaw, cell=99)])); e.append(c.area[0]/(min(h, h2)*min(d, d2))-1 if c.nj else -1)
    return float(np.abs(e).max())
if __name__ == '__main__': print('worst patch error %.2f%%' % (100*worst()))
