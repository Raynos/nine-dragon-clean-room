/** Independent linear premultiplied texture mip filtering with one source row at a time.
 * Reproduces a full double-precision vertical-then-horizontal integral image exactly.
 * Each requested independent mip uses the full-resolution source, not the previous mip.
 * Source-independent CPU library. No renderer, geometry, network or source data. */
export interface MipRequest { level:number;width:number;height:number }
export type RowSink = (level:number,y:number,row:Float32Array)=>void;
interface State {level:number;width:number;height:number;ix:Int32Array;jx:Int32Array;fx:Float64Array;iy:Int32Array;jy:Int32Array;fy:Float64Array;next:number;prior:Float64Array;denom:number}
const axis=(input:number,output:number)=>{const lo=new Int32Array(output+1),hi=new Int32Array(output+1),frac=new Float64Array(output+1),step=input/output;for(let i=0;i<=output;i++){const x=i===output?input:i*step,k=Math.floor(x);lo[i]=k;hi[i]=Math.min(k+1,input);frac[i]=x-k;}return {lo,hi,frac};};
export class StreamedAreaMips {
 private column:Float64Array;private old:Float64Array;private now:Float64Array;private states:State[];private sourceRows=0;
 constructor(readonly width:number,readonly height:number,readonly channels:number,requests:readonly MipRequest[],private readonly sink:RowSink){
  if([width,height,channels].some(x=>!Number.isInteger(x)||x<=0)||new Set(requests.map(r=>r.level)).size!==requests.length||requests.some(r=>!Number.isInteger(r.level)||r.level<0||!Number.isInteger(r.width)||!Number.isInteger(r.height)||r.width<1||r.height<1||r.width>width||r.height>height))throw Error('invalid source/mip dimensions');
  this.column=new Float64Array(width*channels);this.old=new Float64Array((width+1)*channels);this.now=new Float64Array((width+1)*channels);this.states=requests.map(r=>{const x=axis(width,r.width),y=axis(height,r.height);return {...r,ix:x.lo,jx:x.hi,fx:x.frac,iy:y.lo,jy:y.hi,fy:y.frac,next:0,prior:new Float64Array((r.width+1)*channels),denom:(width/r.width)*(height/r.height)};});
 }
 push(row:Float32Array){
  if(row.length!==this.width*this.channels||this.sourceRows===this.height)throw Error('unexpected source row');const c=this.channels,j=++this.sourceRows;for(let i=0;i<row.length;i++)this.column[i]+=row[i];
  const prev=this.old;this.old=this.now;this.now=prev;for(let k=0;k<c;k++)this.now[k]=0;for(let x=0;x<this.width;x++)for(let k=0;k<c;k++)this.now[(x+1)*c+k]=this.now[x*c+k]+this.column[x*c+k];
  for(const s of this.states){while(s.next<=s.height&&s.jy[s.next]<=j){const i=s.next++;if(s.jy[i]!==j||!(s.iy[i]===j-1||s.iy[i]===j))throw Error('source row boundary missed');const I=s.iy[i]===j?this.now:this.old,J=this.now,fy=s.fy[i],oneY=1-fy,F=new Float64Array((s.width+1)*c);
   for(let x=0;x<=s.width;x++){const fx=s.fx[x],oneX=1-fx,a=s.ix[x]*c,b=s.jx[x]*c;for(let k=0;k<c;k++)F[x*c+k]=I[a+k]*oneX*oneY+I[b+k]*fx*oneY+J[a+k]*oneX*fy+J[b+k]*fx*fy;}
   if(i){const out=new Float32Array(s.width*c),p=s.prior;for(let x=0;x<s.width;x++)for(let k=0;k<c;k++){const a=x*c+k,b=a+c;out[a]=(F[b]-p[b]-F[a]+p[a])/s.denom;}this.sink(s.level,i-1,out);}s.prior=F;
  }}
 }
 finish(){if(this.sourceRows!==this.height||this.states.some(s=>s.next!==s.height+1))throw Error('incomplete source image/mip');}
}
