"""Build an isolated current-source overlay from an existing complete TS sparse checkout.
No shared checkout modifications. Identical binary/JSON data may be copied from the old
pin, only after comparing git blob IDs; changed data must be read from the new pin.
Set GIT_DIR to the current repo's actual gitdir and GIT_WORK_TREE to this overlay for
the native hook's source JSON imports. Existing dependencies may be symlinked read-only.
"""
from pathlib import Path
import shutil,subprocess,os,sys
old,src,dst=map(Path,sys.argv[1:4]);dst.mkdir(exist_ok=True)
for part in ('src','pages'):
 for p in (src/part).rglob('*.ts'):
  rel=p.relative_to(src);f=dst/rel;f.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(p,f)
for p in ('package.json','pages/city/places.json','src/zone/city/cuts/878defec.json','src/zone/city/roofs/878defec.json','src/zone/city/land/878defec.raised.json','src/zone/city/land/878defec.land'):
 f=dst/p;f.parent.mkdir(parents=True,exist_ok=True)
 if (src/p).is_file():shutil.copy2(src/p,f);continue
 a=subprocess.check_output(['git','-C',str(src),'ls-tree','HEAD',p],text=True);b=subprocess.check_output(['git','-C',str(old),'ls-tree','HEAD',p],text=True)
 if a==b:shutil.copy2(old/p,f)
 else:f.write_bytes(subprocess.check_output(['git','-C',str(src),'show','HEAD:'+p],env={**os.environ,'GIT_NO_LAZY_FETCH':'1'}))
if not (dst/'node_modules').exists():(dst/'node_modules').symlink_to((old/'node_modules').resolve(),target_is_directory=True)
print('Direct current source overlay ready')
