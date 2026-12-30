import {root,commit} from './hooks.mjs'; import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib'; import {join} from 'node:path';import {pathToFileURL} from 'node:url'; import assert from 'node:assert/strict';
const dir=process.argv[3],d=JSON.parse(gunzipSync(readFileSync(join(dir,'source-native.json.gz'))));
const {joinMesh}=await import(pathToFileURL(join(root,'src/page/cells.ts')));const {thrown}=await import(pathToFileURL(join(root,'src/fronts/plain.ts')));
const out={};
for(const h of d.targets)for(const f of h.fronts){
 const r=h.rows[0],[x,y,z]=r.center,[hx,hy,hz]=r.half;
 const g=joinMesh([{x,y,z,hx,hy,hz,rot:r.rot,tone:r.tone,paint:r.paint}],undefined,[0,0,0]);
 const name=f.id.slice(-2), side={'x+':0,'x-':1,'z+':4,'z-':5}[name],offset=side*4*3;
 const phase=Array.from(g.paint.slice(offset,offset+12)).filter((_,i)=>i%3===1);
 const own=g.paint[offset+2];assert.equal(own,f.seed);
 const ang=f.turn*Math.PI/180,co=Math.cos(ang),si=Math.sin(ang),expected=[[0,0],[f.wide,0],[f.wide,f.high],[0,f.high]].map(([a,b])=>[f.at[0]+co*a,f.at[1]+b,f.at[2]-si*a]);
 const actual=Array.from({length:4},(_,i)=>Array.from(g.pos.slice(offset+i*3,offset+i*3+3)));
 const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));const cornerMaxError=Math.max(...expected.map(a=>Math.min(...actual.map(b=>distance(a,b)))));assert(cornerMaxError<.003,cornerMaxError);
 const n=Math.max(...phase),bw=f.wide/n,base=f.at[1],delta=(r.paint.as-64)/4,first=Math.floor((base-delta)/3+1e-5);
 const forward=name==='x-'||name==='z+';
 const windows=[],hazards=[];
 const put=(l,b,r,t,type)=>{if(r>0&&l<f.wide&&t>0&&b<f.high)hazards.push([l,b,r,t,type]);};
 const lr=(l,r)=>forward?[l,r]:[1-r,1-l];
 for(let col=0;col<n;col++)for(let k=first;k*3+delta<base+f.high;k++){
   const yy=k*3+delta-base,xx=col*bw,no=forward?col:n-1-col,t=thrown(no,k,own,base+yy);
   if(t.kind==='none')continue;const [a,b]=lr(t.x0,t.x1),l=xx+a*bw,rr=xx+b*bw,y0=yy+t.y0,y1=yy+t.y1;
   put(l,y0,rr,y1,'window');
   if(t.kind==='shutters')put(l-.17*bw,y0-.03,rr+.17*bw,y1+.03,'shutters');
   if(t.kind==='balcony')put(xx+.06*bw,yy-.02,xx+.94*bw,yy+2.75,'balcony');
   if(t.hood)put(l-.06*bw,y1+.06,rr+.06*bw,y1+.24,'hood');
   if(t.cooler){const [a,b]=lr(.52,.8); put(xx+a*bw,yy+.30,xx+b*bw,yy+.76,'cooler');}
   if(t.pipe){const a=forward?xx:xx+bw;put(a-.06,yy,a+.06,yy+3,'pipe')}
   const L=Math.max(0,l),R=Math.min(f.wide,rr),B=Math.max(0,y0),T=Math.min(f.high,y1);
   if(R-L>.06&&T-B>.06)windows.push({rect:[L,B,R,T],kind:t.kind,behind:t.behind,rail:t.solid?'wall':'bars'});
 }
 out[f.id]={phase,own,n,forward,cornerMaxError,windows,hazards};
}
writeFileSync(join(dir,'nominal-mask.json'),JSON.stringify(out,null,2)+'\n')
console.log('stock nominal masks',Object.fromEntries(Object.entries(out).map(([k,v])=>[k,[v.n,v.phase,v.own,v.windows.length,v.hazards.length]])))
