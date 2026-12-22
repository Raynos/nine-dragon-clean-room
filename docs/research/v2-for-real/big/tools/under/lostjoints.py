"""joints cast to rock that the bridge cut: how many there are, how many still touch, and how well. lostjoints.py groups+groups"""
import sys,json,collections; import teststand as T, core, numpy as np
for names in sys.argv[1].split('+'):
    sel=[json.loads(json.dumps(q)) for q in T.pick(names)]; d,_=T.export(sel,names); ids={p['id']:p for p in d['pieces']}
    c0=T.City(json.loads(json.dumps(d)),log=lambda *a:None); con=c0.con; nm=[p['id'] for p in c0.pieces]; near={}; area={}
    for a,b,ar in zip(c0.pc[con['a']].tolist(),c0.pc[con['b']].tolist(),np.ones(len(con['a'])).tolist()):
        near.setdefault(nm[a],set()).add(nm[b]); near.setdefault(nm[b],set()).add(nm[a]); area[nm[a],nm[b]]=area[nm[b],nm[a]]=area.get((nm[a],nm[b]),0)+ar
    st=collections.Counter(); bad=[]; J=d['joints']
    for j in J:
        for e,o in (('a','b'),('b','a')):
            b=j[e]
            if not b.startswith(('peg.','rock.','cliff.','rock:')): continue
            kd=j['type']+' '+b.split('.')[0].split(':')[0]+(' cut' if b[-1]=='*' else ' whole'); hit=[n for n in near.get(j[o],()) if (n.startswith(b[:-1]) if b[-1]=='*' else n==b)]
            st[kd]+=1
            if not hit: st[kd+' TOUCHES NOTHING']+=1; bad.append((j[o],b,j['type'],[k for k in ids if k.startswith(b.rstrip('*').rstrip('~')+'~')].__len__()))
            break
    gr=sum(1 for p in d['pieces'] if p['kind']=='ground'); lone=[p['id'] for p in d['pieces'] if p['kind']=='beam' and p['id'].endswith('.prop') and p['id'] in near and not any(n.startswith('rock.') for n in near[p['id']])]
    print('==',names,'rock pieces',gr,'joints to rock',dict(st)); print('   no touch:',bad[:4]); print('   props that touch no rock:',len(lone),lone[:4])
