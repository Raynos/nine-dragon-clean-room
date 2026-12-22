"""where pieces stand: spots.py id [id...], * at the end allowed"""
import json,sys
for q in json.load(open('pieces.json')):
    if any(q['id']==w or w.endswith('*') and q['id'].startswith(w[:-1]) for w in sys.argv[1:]): print(q['id'],q['kind'],[round(v,1) for v in q['c']],[round(v,1) for v in q['size']],round(q.get('yaw',0),1),q.get('on'))
