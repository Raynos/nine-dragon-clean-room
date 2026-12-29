import type { Paint, Shape, V3 } from '../../../look/parts/shape';
import { dark, rice } from './reed';

// Cloth stretched over Pak's six cane ribs. Front, reverse and the
// narrow hanging edge share the knots so no daylight splits a seam.
const blue:Paint={scan:'plaster-pink',tint:[.22,.76,.83],wet:.64,grime:.44};
const flax:Paint={scan:'plaster-pink',tint:[1.3,1.21,.97],wet:.43,grime:.62};
const patch:Paint={scan:'plaster-pink',tint:[1.01,.23,.12],grime:.67,wet:.19};
export function shade(s:Shape,low=false){
  const x=(i:number)=>(i-2.5)*(low?.447:.37);
  const back=low?-.389:-.486,front=low?.352:.714;
  const fabric=low?{...blue,tint:[.13,.64,.61] as const}:blue;
  function cloth(i:number,t:number):V3{
    const fall=(i%2?.05:.03)*Math.sin(t*Math.PI);
    return [x(i),2.199+(low?.176:.279)*(1-t)-fall,back+(front-back)*t];
  }
  function seam(a:V3,b:V3,c:V3,d:V3,colour:Paint,hem=false){
    const inside=([u,h,v]:V3):V3=>[u,h-(hem?0:.009),v-(hem?.009:0)];
    s.quad(a,b,c,d,colour,{u0:a[0],v0:-a[2],top:9,base:9});
    s.quad(inside(b),inside(a),inside(d),inside(c),{...colour,wet:0,glow:.009});
  }
  for(let i=0;i<=5;i++){
    const line:V3[]=[];
    for(let j=0;j<=4;j++){
      const [u,y,z]=cloth(i,j/4);
      line.push([u,y-.018,z]);
      if(i===5 || !j)continue;
      seam(cloth(i,j/4),cloth(i+1,j/4),cloth(i+1,(j-1)/4),cloth(i,(j-1)/4),
        i%2?flax:fabric);
    }
    s.tube(line,.014,dark,5);
    if(i===5)continue;
    const u=x(i), v=x(i+1), y=2.064-.012*(i%3);
    seam([u+.012,y,front+.018],[v-.014,y-.023,front+.027],cloth(i+1,1),cloth(i,1),i%2?flax:fabric,true);
    s.tube([[u+.014,y+.009,front+.022],[v-.014,y-.014,front+.03]],.009,dark,4);
  }
  const wide=x(5)+.02,top=low?2.349:2.452;
  s.tube([[-wide,2.164,front-.018],[wide,2.165,front-.018]],.022,dark,5);
  s.tube([[-wide,top,back],[wide,top,back]],.022,dark,5);
  if(low){
    for(const i of [1,3]){
      const a=x(i)+.161;
      s.tube([[a,2.134,front+.021],[a+.127,2.122,front+.021]],.014,dark,5);
      s.tube([[a+.03,2.089,front+.033],[a+.102,2.083,front+.033]],.01,dark,5);
    }
    return;
  }
  // A split hem and a corner of old red apron, taken up with five stitches.
  const x0=x(1)+.033;
  seam([x0,2.039,.749],[x0+.173,2.027,.748],[x0+.166,2.164,.746],[x0-.008,2.154,.746],patch,true);
  for(let j=0;j<5;j++){
    const u=x0+.013+.032*j;
    s.tube([[u,2.139,.752],[u+.011,2.162,.754]],.004,rice,4);
  }
}
