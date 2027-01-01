import assert from 'node:assert/strict';
import {StreamedAreaMips} from './streamed-area-mips.ts';

function expected(input:Float32Array,w:number,h:number,c:number,mw:number,mh:number) {
 const out=new Float32Array(mw*mh*c);
 for(let y=0;y<mh;y++) for(let x=0;x<mw;x++) {
  const x0=x*w/mw,x1=(x+1)*w/mw,y0=y*h/mh,y1=(y+1)*h/mh;
  for(let k=0;k<c;k++) {
   let sum=0;
   for(let j=Math.floor(y0);j<Math.ceil(y1);j++) for(let i=Math.floor(x0);i<Math.ceil(x1);i++) {
    const a=Math.max(0,Math.min(x1,i+1)-Math.max(x0,i))*Math.max(0,Math.min(y1,j+1)-Math.max(y0,j));
    if(i<w && j<h) sum+=a*input[(j*w+i)*c+k];
   }
   out[(y*mw+x)*c+k]=sum/((x1-x0)*(y1-y0));
  }
 }
 return out;
}
function actual(input:Float32Array,w:number,h:number,c:number,requests:{level:number,width:number,height:number}[]) {
 const result=new Map<number,Float32Array>(), next=new Map<number,number>();
 for(const r of requests){result.set(r.level,new Float32Array(r.width*r.height*c));next.set(r.level,0);}
 const m=new StreamedAreaMips(w,h,c,requests,(l,y,row)=> {
  assert.equal(y,next.get(l));next.set(l,y+1);const r=requests.find(r=>r.level===l)!;
  assert.equal(row.length,r.width*c);result.get(l)!.set(row,y*row.length);
 });
 for(let y=0;y<h;y++)m.push(input.subarray(y*w*c,(y+1)*w*c));
 m.finish(); return result;
}
function compare(a:Float32Array,b:Float32Array,tol=1e-6){assert.equal(a.length,b.length);for(let i=0;i<a.length;i++)assert.ok(Math.abs(a[i]-b[i])<=tol, 'mismatch at '+i+': '+a[i]+' vs '+b[i]);}
let tests=0;
{
 const exact=new Float32Array([0,1,2,3,4,5,6,7,8,9,10,11]);
 const r=actual(exact,3,2,2,[{level:0,width:3,height:2},{level:9,width:1,height:1}]);
 assert.deepEqual(r.get(0),exact);assert.deepEqual(r.get(9),new Float32Array([5,6])); tests++;
}
{
 const w=17,h=11,c=4, a=new Float32Array(w*h*c);
 for(let i=0;i<a.length;i++) a[i]=(i%4===3)?1:(i%13)/17;
 const req=[{level:7,width:6,height:5},{level:0,width:17,height:11},{level:9,width:1,height:1}];
 const r=actual(a,w,h,c,req);
 for(const m of req) compare(r.get(m.level)!,expected(a,w,h,c,m.width,m.height)); tests++;
}
{
 // Preserve sparse low-intensity emission through the independently filtered lower levels.
 const w=23,h=13,c=4,a=new Float32Array(w*h*c);a[(11*w+18)*c+2]=0.03125;
 const req=[{level:1,width:8,height:4},{level:2,width:3,height:2},{level:3,width:1,height:1}];
 const r=actual(a,w,h,c,req);for(const m of req)compare(r.get(m.level)!,expected(a,w,h,c,m.width,m.height),1e-8);
 assert.ok(r.get(3)![2]>0);tests++;
}
{
 // Independent arbitrary-dimension and signed channel fuzz, with exact overlap reference.
 let seed=0x12345678;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let n=0;n<160;n++){
  const w=1+Math.floor(rand()*25),h=1+Math.floor(rand()*21),c=1+Math.floor(rand()*6);
  const a=Float32Array.from({length:w*h*c},()=>rand()*2-1);
  const req=Array.from({length:5},(_,level)=>({level,width:1+Math.floor(rand()*w),height:1+Math.floor(rand()*h)}));
  const r=actual(a,w,h,c,req);for(const m of req)compare(r.get(m.level)!,expected(a,w,h,c,m.width,m.height));
 }tests++;
}
{
 const sink=()=>{};const req=[{level:0,width:1,height:1}];
 assert.throws(()=>new StreamedAreaMips(0,1,1,req,sink));assert.throws(()=>new StreamedAreaMips(1,1,1,[...req,...req],sink));
 assert.throws(()=>new StreamedAreaMips(1,1,1,[{level:0,width:2,height:1}],sink));
 let m=new StreamedAreaMips(1,2,2,req,sink);
 assert.throws(()=>m.push(new Float32Array([1])));assert.throws(()=>m.finish());
 m.push(new Float32Array([1,2]));m.push(new Float32Array([3,4]));m.finish();
 assert.throws(()=>m.push(new Float32Array([5,6])));tests++;
}
console.log(JSON.stringify({tests,seededCases:160,independentlyComparedMipRequests:800,result:'PASS',reference:'explicit overlapping source texel area integration'}));
