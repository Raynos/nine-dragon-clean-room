"""several scripts on one build, one after the other: multi.py "script.py args" "script.py args" ... Quotes inside work as in a shell. KEEP=/a/folder: leaves a copy of what was built there, to look things up in afterwards"""
import json,os,shlex,shutil,subprocess,sys
if os.environ.get('KEEP'): [shutil.copy(f,os.environ['KEEP']+'/'+f) for f in ('pieces.json','fixed.json') if os.path.exists(f)]
for c in sys.argv[1:]:
    if os.path.exists('res.json'): os.remove('res.json')
    print('##',c,flush=True); print('## ended with',subprocess.run([sys.executable,*shlex.split(c)]).returncode,flush=True)
    if c.startswith('teststand.py') and os.path.exists('res.json'):                                                         # a zero counts only with VERDICT True: every gust found its rest, no lifted foot ended inside what it stood on
        for r in json.load(open('res.json')):
            f=(r or {}).get('feet') or {}; print('   VERDICT',f.get('verdict'),{k:(v if not isinstance(v,(list,dict)) else (len(v),v[:4] if isinstance(v,list) else dict(list(v.items())[:4]))) for k,v in f.items() if k!='verdict'},flush=True)
