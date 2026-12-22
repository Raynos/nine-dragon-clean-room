"""run a command and end it, with everything it started, as soon as one of its processes holds more than GB (4) of memory or it has worked MIN (12) minutes: capped.py command..."""
import subprocess,sys,time,os,signal
G=float(os.environ.get('GB','4')); T=60*float(os.environ.get('MIN','12')); p=subprocess.Popen(sys.argv[1:],start_new_session=True); t0=None
def end(why): print('ENDED:',why,flush=True); os.killpg(p.pid,signal.SIGKILL); sys.exit(3)
while p.poll() is None:
    time.sleep(.5); R=[l.split(None,3) for l in subprocess.run(['ps','-axo','pgid=,rss=,pid=,command='],capture_output=True,text=True).stdout.splitlines()]
    mine=[(int(r[1])/1048576,r[3][:90]) for r in R if len(r)>3 and r[0]==str(p.pid)]
    if mine and max(mine)[0]>G: end(f'{max(mine)[0]:.1f} GB in {max(mine)[1]}')
    if any('python' in m[1].lower() for m in mine): t0=t0 or time.time()
    if t0 and time.time()-t0>T: end(f'over {T/60:.0f} minutes')
sys.exit(p.returncode)
