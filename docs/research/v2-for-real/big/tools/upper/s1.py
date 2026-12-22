from study import *
d=data('u.laststair,u.switchhouse')
def keep(l):
    def f(d): d['pieces']=[p for p in d['pieces'] if p['kind']=='ground' or 'leg' in p['id'] or ('.' in p['id'][2:] and any(p['id'].split('.')[2].startswith(k) and p['id'].split('.')[2][len(k):].isdigit() and int(p['id'].split('.')[2][len(k):])<l for k in ('c','bv','bu','f','back','north','spine','cross')))]
    return f
def deep(d):
    for p in d['pieces']:
        if '.bv' in p['id'] or '.bu' in p['id']: top=p['mid'][1]+p['size'][1]/2; p['size'][1]=1.8; p['mid'][1]=top-.9
go('as is',d); go('no wind',d,wind=0.); go('one hall',d,keep(1)); go('two halls',d,keep(2)); go('one hall no wind',d,keep(1),0.); go('deep beams',d,deep)
