import tube, core, copy, sys
def one(d,tag):
    c=core.City(d,log=lambda *a:None); r=core.Run(c,log=lambda *a:None,max_rounds=1).go(); rep=r.report(); o={}
    for q in rep:
        k=q['id'].split('.')[0]; j=q['id'].split('.')[1] if '.' in q['id'] else ''
        if q['load']>o.get(k,(0,))[0]: o[k]=(round(q['load']),q['id'],q['limit'])
    print(tag,o,flush=True)
b=tube.build()
one(b,'as is')
d=copy.deepcopy(b); d['wind']=0.; one(d,'no wind')
d=copy.deepcopy(b); d['pieces']=[p for p in d['pieces'] if p['id'].split('.')[0] not in ('street','bracket')]; one(d,'no streets')
d=copy.deepcopy(b); d['pieces']=[p for p in d['pieces'] if p['id'].split('.')[0]!='new']; one(d,'no New Tower')
d=copy.deepcopy(b); d['wind']=0.; d['pieces']=[p for p in d['pieces'] if p['id'].split('.')[0] not in ('street','bracket')]; one(d,'no streets, no wind')
