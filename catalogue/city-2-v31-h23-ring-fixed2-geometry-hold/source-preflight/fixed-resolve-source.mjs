// Same H22 fixed sample source display resolve, no changed algorithm.
export function fixedResolve(word,w,h,scale,assert){
 const half=(u)=>{const s=(u&0x8000)?-1:1,e=(u>>10)&31,m=u&1023;if(e===31)return m?NaN:s*Infinity;return s*(e===0?Math.pow(2,-14)*(m/1024):Math.pow(2,e-15)*(1+m/1024));};
 const clamp01=v=>Math.max(0,Math.min(1,v));
 const srgb=v=>Math.round(clamp01(v<=.0031308?12.92*v:1.055*Math.pow(v,1/2.4)-.055)*255);
 const fit=v=>(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081);
 const displayResolve=(word)=>{
   const dw=w/scale,dh=h/scale,linear=new Float32Array(dw*dh*4),rgb=new Uint8Array(dw*dh*3);
   const n=scale*scale;
   for(let y=0;y<dh;y++)for(let x=0;x<dw;x++){
     const i=(y*dw+x)*4, acc=[0,0,0,0];
     for(let sy=0;sy<scale;sy++)for(let sx=0;sx<scale;sx++){const k=((y*scale+sy)*w+x*scale+sx)*4;for(let j=0;j<4;j++){const v=half(word[k+j]);assert(Number.isFinite(v),'nonfinite actual RGBA16F source pixel');acc[j]+=v;}}
     for(let j=0;j<4;j++)linear[i+j]=Math.fround(acc[j]/n);
     const r=linear[i]*(1.05/.6),g=linear[i+1]*(1.05/.6),b=linear[i+2]*(1.05/.6);
     const rr=fit(.59719*r+.35458*g+.04823*b),gg=fit(.07600*r+.90834*g+.01566*b),bb=fit(.02840*r+.13383*g+.83777*b);
     rgb[(i/4)*3]=srgb(clamp01(1.60475*rr-.53108*gg-.07367*bb));
     rgb[(i/4)*3+1]=srgb(clamp01(-.10208*rr+1.10813*gg-.00605*bb));
     rgb[(i/4)*3+2]=srgb(clamp01(-.00327*rr-.07276*gg+1.07602*bb));
   }
   return {dw,dh,linear,rgb};
 };
 return displayResolve(word);
}
