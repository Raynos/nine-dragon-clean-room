// Local native KTX2 scans -> 512px RGBA for the review renderer. No remote downloads.
import {readFileSync,writeFileSync,copyFileSync,mkdirSync,readdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';
import {execFileSync} from 'node:child_process';
const dir=resolve(process.argv[2]),game=resolve(process.argv[3]),three=resolve(process.env.CITY2_THREE_DIR);
mkdirSync(dir,{recursive:true});
const basisPath=join(three,'examples/jsm/libs/basis');
copyFileSync(join(basisPath,'basis_transcoder.js'),join(dir,'basis.cjs'));
const BASIS=createRequire(import.meta.url)(join(dir,'basis.cjs'));
const m=await BASIS({wasmBinary:readFileSync(join(basisPath,'basis_transcoder.wasm'))});
m.initializeBasis();
const rawDir=join(game,'src/look/scans/files');
for(const f of readdirSync(rawDir).filter(f=>/\.(colour|relief)\.ktx2$/.test(f))){
 const k=new m.KTX2File(new Uint8Array(readFileSync(join(rawDir,f))));
 if(!k.isValid()||!k.startTranscoding())throw Error('KTX2 '+f);
 const mip=Math.min(1,k.getLevels()-1), li=k.getImageLevelInfo(mip,0,0), fmt=13, out=new Uint8Array(k.getImageTranscodedSizeInBytes(mip,0,0,fmt));
 if(!k.transcodeImage(out,mip,0,0,fmt,0,-1,-1))throw Error('transcode '+f);
 const [w,h]=[li.origWidth,li.origHeight], name=f.replace('.ktx2',''), png=join(dir,name+'.png');
 execFileSync('python',['-c','from PIL import Image; import sys; w,h=map(int,sys.argv[2:]); im=Image.frombytes("RGBA",(w,h),sys.stdin.buffer.read()); im.save(sys.argv[1])',png,String(w),String(h)],{input:out});
 k.close();k.delete();
}
