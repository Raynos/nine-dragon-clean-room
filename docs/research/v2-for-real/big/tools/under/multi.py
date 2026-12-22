"""several scripts on one build, one after the other: multi.py "script.py args" "script.py args" ... Quotes inside work as in a shell. KEEP=/a/folder: leaves a copy of what was built there, to look things up in afterwards"""
import os,shlex,shutil,subprocess,sys
if os.environ.get('KEEP'): shutil.copy('pieces.json',os.environ['KEEP']+'/pieces.json')
for c in sys.argv[1:]: print('##',c,flush=True); print('## ended with',subprocess.run([sys.executable,*shlex.split(c)]).returncode,flush=True)
