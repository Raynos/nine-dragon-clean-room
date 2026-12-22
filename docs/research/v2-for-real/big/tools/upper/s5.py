from study import *
d=data('u.richA')
def P_(d): return {p['id']:p for p in d['pieces']}
def lift(p,h): p['size'][1]-=h; p['mid'][1]+=h/2
def slab(d,under,over,h,L,mat=None):
    q=P_(d); o=q[over]; y=o['mid'][1]-o['size'][1]/2; lift(o,h); d['pieces'].append(dict(id=f'tr.{over}',group=o.get('group'),kind='slab',mid=[o['mid'][0],y+h/2,o['mid'][2]],size=[L,h,L],yaw=o['yaw'],**({'mat':mat} if mat else {})))
def tr(h,mat=None):
    def f(d): slab(d,'lob','u.richA.s0',h,26.,mat); slab(d,'o1','u.richA.s1',h,24.,mat)
    return f
def mega(*n):
    def f(d):
        for i in n: P_(d)[i]['mat']='mega'
    return f
def wide(w,h=0):
    def f(d):
        q=P_(d)
        for i in ('u.richA.lobcore','u.richA.o1.core'): q[i]['size'][0]=q[i]['size'][2]=w
        if h: tr(h)(d)
    return f
print({i:(p['size'],p.get('mat')) for i,p in P_(d).items() if i.split('.')[-1] in ('s0','s1','s2','raft','lobcore','core')})
go('transfer 1.6',d,tr(1.6),n=3); go('s0 s1 mega',d,mega('u.richA.s0','u.richA.s1'),n=3); go('core 15 m',d,wide(15.),n=3); go('core 15, transfer 1.6',d,wide(15.,1.6),n=3); go('core 18',d,wide(18.),n=3)
