"""every module a build needs, found by following the imports from scene.py and teststand.py, also those inside functions:   needs.py [FOLDER]
Ends with 1 and names what is missing, before a build runs ten minutes and then stops. A missing module counts only if the city folder has one of that name (last commit)."""
import os,re,sys
LINE=re.compile(r'(?:^|[;:])[ \t]*(?:from[ \t]+(\w+)[ \t]+import|import[ \t]+([\w, .]+))',re.M)
def names(src):
    out=set()
    for a,b in LINE.findall(src):
        out|={a} if a else {w.strip().split(' as ')[0].split('.')[0].strip() for w in b.split(',')}
    return out-{''}
def follow(start,where):
    """where(name) gives the source of a module or None. Returns the names found and the names not found"""
    seen,lost,todo={},set(),list(start)
    while todo:
        n=todo.pop()
        if n in seen or n in lost: continue
        s=where(n)
        if s is None: lost.add(n); continue
        seen[n]=1; todo+=names(s)
    return set(seen),lost
read=lambda d:(lambda n:open(f'{d}/{n}.py').read() if os.path.exists(f'{d}/{n}.py') else None)
if __name__=='__main__':
    D=sys.argv[1] if len(sys.argv)>1 else '.'; H=os.path.dirname(os.path.abspath(__file__))+'/t/head/city'
    got,lost=follow(('scene','teststand','upper'),read(D)); bad=sorted(n for n in lost if os.path.exists(f'{H}/{n}.py') and n not in ('under','fill_under','fill_upper'))
    if bad: sys.exit('MISSING modules: '+', '.join(bad)+'. Run sync.py')
    print('modules',len(got),'all there')
