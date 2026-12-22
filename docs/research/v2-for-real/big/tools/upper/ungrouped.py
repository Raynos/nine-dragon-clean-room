"""which load-bearing pieces of mine are in no test group: ungrouped.py [pieces.json]. A piece that no group names is never tested, and a table of zeros does not say so"""
import json,sys,fnmatch,collections
P=json.load(open(sys.argv[1] if len(sys.argv)>1 else 't/dev/pieces.json'))
G=[(l.split('|')[0],l.strip().split('|')[1].split(',')) for l in open('groups.txt') if '|' in l]
pats=[p for _,ps in G for p in ps if not p.startswith('@')]
def named(i):
    parts=i.split('.'); pre=['.'.join(parts[:k]) for k in range(1,len(parts)+1)]
    return any(fnmatch.fnmatchcase(x,p) for p in pats for x in (pre if '*' not in p else [i]))
n=collections.Counter(); walks=collections.Counter()
for q in P:
    if q.get('own')=='upper' and not named(q['id']): n['.'.join(q['id'].split('.')[:2]).rstrip('0123456789')]+=1
print('pieces in no group:',sum(n.values()),'(the group @walks picks its own)'); [print('  ',k,v) for k,v in n.most_common()]
