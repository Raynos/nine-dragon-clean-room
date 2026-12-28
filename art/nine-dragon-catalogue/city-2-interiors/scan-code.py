"""Index source coverage in a pinned City 2 Git tree, not generated art counts."""
import csv, pathlib, re, subprocess, sys
repo, out = sys.argv[1:3]
out = pathlib.Path(out)
out.mkdir(parents=True, exist_ok=True)
base = ['git', '-C', repo]
def git(*args):
    return subprocess.check_output(base+list(args))
head = git('rev-parse','HEAD').decode().strip()
tree = git('ls-tree','-rz',head,'src','tools','pages')
words = {
    'room':r'\b(?:roomsOf|RoomCard|drawRoom|roomOfCard|indoors|placeIn)\b',
    'props':r'\b(?:Props|LOOKS|lookOf|Stood|catalogue|sizeOf)\b',
    'scenery':r'\b(?:facade|façade|skyline|fronts|galleries|balconies)\b',
    'distance':r'\b(?:LOD|fog|haze|cheap3d|viewDistance)\b',
}
rx = re.compile('|'.join('(?P<%s>%s)'%x for x in words.items()), re.I)
proc = subprocess.Popen(base+['cat-file','--batch'], stdin=subprocess.PIPE,stdout=subprocess.PIPE)
with (out/'source-coverage.csv').open('w',newline='') as f:
    writer = csv.writer(f)
    writer.writerow(('revision','path','lines','bytes',*words))
    n = lines = 0
    for record in tree.split(b'\0'):
        if not record:continue
        attrs, path = record.split(b'\t',1)
        if not path.lower().endswith((b'.ts',b'.tsx',b'.js',b'.mjs',b'.jsx',b'.wgsl',b'.glsl',b'.css',b'.html')):continue
        _,kind,blob = attrs.split()
        if kind!=b'blob':continue
        proc.stdin.write(blob+b'\n')
        proc.stdin.flush()
        header=proc.stdout.readline().split()
        if len(header)!=3 or header[1]!=b'blob':raise RuntimeError((path,header))
        size=int(header[2])
        raw=proc.stdout.read(size)
        if len(raw)!=size or proc.stdout.read(1)!=b'\n':raise RuntimeError(path)
        scores=dict.fromkeys(words,0)
        for hit in rx.finditer(raw.decode('utf-8',errors='replace')):scores[hit.lastgroup]+=1
        line=raw.count(b'\n')+int(bool(raw) and not raw.endswith(b'\n'))
        writer.writerow((head,path.decode(),line,size,*scores.values()))
        n+=1
        lines+=line
proc.stdin.close()
assert proc.wait()==0
print(f'{n} files, {lines} lines mechanically scanned at {head}')
