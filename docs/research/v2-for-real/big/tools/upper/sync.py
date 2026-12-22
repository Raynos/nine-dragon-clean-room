"""take the shared files again from the city folder; never touch my own files, never write to the city folder"""
_ROOT=next(str(p) for p in __import__('pathlib').Path(__file__).resolve().parents if (p/'.city-root').exists())  # the folder of the city tools, wherever it is
import shutil, os, filecmp
A = (_ROOT+'/city/')
B = (_ROOT+'/upper/')
for f in 'ground districts kit skeleton band fill_under fill_mix fill_upper scene shot sheet check measure sight teststand trial city under'.split():
    a, b = A+f+'.py', B+f+'.py'
    if os.path.exists(a) and not (os.path.exists(b) and filecmp.cmp(a, b, False)): shutil.copy(a, b); print('took', f)
if not filecmp.cmp(A+'look', B+'look', False): shutil.copy(A+'look', B+'look'); print('took look')

# my own copy of the export: names may start with u. or d., and a leaning strut has the size it is drawn with (patched here until the owner takes it)
t=open(B+'teststand.py').read()
if 'def SP(' not in t:
    t=t.replace("LV={}\n","def SP(i): return (i.replace('.','_',1) if i[:2] in ('u.','d.') else i).split('.')\nLV={}\n",1).replace("q['id'].split('.')","SP(q['id'])").replace("size=[2.4,2.4])); continue","size=[min(2.4,q['size'][1]),min(2.4,q['size'][2])])); continue")
    t=t.replace("id=f'cliff.{i[0]}.{i[1]}.{j}'","id=f'cliff.{i[0]}.{i[1]}.{j}'")
    open(B+'teststand.py','w').write(t); print('patched teststand')
