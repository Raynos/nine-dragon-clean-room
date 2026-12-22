"""what each group is made of in the test: how much of it is storey boxes (shells) and not real walls, floors and posts"""
import collections; import teststand as T
for l in open('groups.txt'):
    if '|' not in l: continue
    n,g=l.strip().split('|')[:2]; ps=T.pick(g); d,_=T.export(ps,g); tot=collections.Counter(); sh=collections.defaultdict(list)
    for p in d['pieces']:
        if p['kind']=='ground': continue
        tot[p['kind']]+=1
        if p['kind']=='shell': s=p['size']; sh['.'.join(p['id'].split('.')[:2])].append(max(s[0],s[2]))
    big={k:(len(v),round(max(v))) for k,v in sh.items() if max(v)>9}
    print(n,'|',sum(tot.values()),'pieces,',tot['shell'],'boxes | over 9 m wide:',big)
