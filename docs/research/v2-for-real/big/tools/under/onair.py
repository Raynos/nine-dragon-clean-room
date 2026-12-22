"""every piece that loses its rock when the rock is cut to the hill, by kind: onair.py groups"""
import sys,json,re,collections; import teststand as T
for g in sys.argv[1].split('+'):
    r=T.run(g); K=collections.defaultdict(list)
    for i in r.get('onair',[]): K[re.sub(r'\d+','#',i)].append(i)
    print('==',g,{k:(len(v),v[:3]) for k,v in K.items()})
