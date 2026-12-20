// A projected warning has three layers. The diagonal hatching shows the
// whole reach, the moving hot edge measures time, and the perimeter doubles
// on lock. Keep the cobbles, shoes and dropped objects visible underneath.
import * as T from 'three/webgpu';
import { TAU } from '../core/rng';
import type { Attack } from '../foes/data';
import { abs, float, fract, fwidth, max, mix, positionWorld, smoothstep, uv, vec3 } from '../look/tsl';

const segments = (arc:number) => Math.max(8, Math.ceil(arc/5));
type Point = [number,number];
const point = (r:number, arc:number, fraction:number):Point => {
  const a = (fraction-.5)*arc*TAU/360;
  return [Math.sin(a)*r, Math.cos(a)*r];
};

class Strip {
  private pos:number[]=[];
  private tex:number[]=[];
  private index:number[]=[];
  pair(a:Point, b:Point, u:number, link:boolean) {
    const i=this.pos.length/3;
    this.pos.push(a[0],0,a[1], b[0],0,b[1]);
    this.tex.push(u,0, u,1);
    if (link) this.index.push(i-2,i-1,i+1,i-2,i+1,i);
  }
  finish() {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(this.tex,2));
    g.setIndex(this.index);
    return g;
  }
}

/** The local V coordinate always runs from the inner edge to the advancing front. */
export function sector(inner:number, outer:number, arc:number) {
  const geo=new Strip(), n=segments(arc);
  for (let i=0; i<=n; i++) geo.pair(point(inner,arc,i/n),point(outer,arc,i/n),i/n,i>0);
  return geo.finish();
}
export function dashField() {
  const geo=new Strip();
  geo.pair([-.5,-.5],[-.5,.5],0,false);
  geo.pair([.5,-.5],[.5,.5],1,true);
  return geo.finish();
}
export const onSpot = (a:Attack) => !!a.ground || a.strike==='leap' || a.strike==='smoke';
export const extent = (a:Attack) => a.strike==='call' ? 1.6 : a.reach+(a.lunge??0);

/** Inset the entire outline by a fixed distance. For a full ring the
 * second stroke must sit OUTSIDE the safe hole, including on lock. */
function outline(geo:Strip, points:Point[], width:number) {
  if (width <= 0) return;
  const n=points.length;
  const normal = ([x,z]:Point,[u,v]:Point) => {
    const k=width/(Math.hypot(u-x,v-z)||1);
    return [(v-z)*k,(x-u)*k];
  };
  let distance=0;
  for (let i=0;i<=n;i++) {
    const last=points[(i+n-1)%n], p=points[i%n], next=points[(i+1)%n];
    const a=normal(last,p), b=normal(p,next);
    const k=1/Math.max(.35,1+(a[0]*b[0]+a[1]*b[1])/(width*width));
    if(i) distance+=Math.hypot(last[0]-p[0],last[1]-p[1]);
    geo.pair(p,[p[0]+(a[0]+b[0])*k,p[1]+(a[1]+b[1])*k],distance,i>0);
  }
}

export function outlineOf(a:Attack, locked:boolean) {
  const geo=new Strip(), span=extent(a);
  const width=locked ? .187 : .109;
  if (a.strike==='dash') {
    for (const dir of [-1,1]) for (const z of [-.5,.5]) {
      geo.pair([dir*span,z],[dir*(span-width),z],z+.5,z>0);
    }
  } else {
    const whole=onSpot(a)||a.strike==='call';
    const inner=a.strike==='call' ? .9*span : whole ? 0 : a.inside??0;
    const arc=whole?360:a.arc??360, n=segments(arc);
    const run=(r:number)=>Array.from({length:arc>=360?n:n+1},(_,i)=>point(r,arc,i/n));
    const band=Math.min(width,(span-inner)*(inner>0 ? .445 : .95));
    if (arc>=360) {
      outline(geo,run(span),band);
      if(inner>0) outline(geo,run(inner).reverse(),band);
    } else {
      outline(geo,[...run(span),...(inner>0?run(inner).reverse():[[0,0] as Point])],band);
    }
  }
  return geo.finish();
}

/** A ring has a fixed inner edge. Only move the outer vertices of a
 * pooled copy. This preserves the hole through every frame of the attack. */
export function advancingRing(floor:T.BufferGeometry) {
  const copy=floor.clone();
  copy.computeBoundingSphere();
  const vertices=copy.getAttribute('position');
  if (vertices instanceof T.BufferAttribute) vertices.setUsage(T.DynamicDrawUsage);
  return copy;
}

export function fillRing(floor:T.BufferGeometry, fill:T.BufferGeometry, fraction:number) {
  const src=floor.getAttribute('position'), out=fill.getAttribute('position');
  for (let i=1;i<src.count;i+=2) {
    const x=src.getX(i-1), z=src.getZ(i-1);
    out.setXYZ(i,x+(src.getX(i)-x)*fraction,0,z+(src.getZ(i)-z)*fraction);
  }
  out.needsUpdate=true;
}

function layer(name:string) {
  const m=new T.MeshBasicNodeMaterial({
    transparent:true, depthWrite:false, side:T.DoubleSide, fog:false, forceSinglePass:true,
  });
  m.name='Warning • '+name;
  return m;
}

export function warningInk() {
  const hatched=layer('reach'), fill=layer('time'), edge=layer('tracking'), fixed=layer('fixed');
  const co=uv(), v=co.y;
  // An anchored bias cut. Fade to average coverage before the small bars
  // start to alias, even at grazing angles from the shoulder camera.
  const turns=positionWorld.x.add(positionWorld.z).mul(1.54);
  const blur=fwidth(turns).clamp(.016,.18);
  const tooth=abs(fract(turns).sub(.5));
  const hard=float(1).sub(smoothstep(float(.09).sub(blur),blur.add(.09),tooth));
  const hatch=mix(hard,.18,smoothstep(.14,.48,fwidth(turns)));
  hatched.colorNode=vec3(.94,.047,.011);
  hatched.opacityNode=hatch.mul(.211).add(.069);

  const pixel=fwidth(v).clamp(.002,.078);
  const wave=smoothstep(.69,.99,v);
  const seam=smoothstep(float(.976).sub(pixel),float(.981).add(pixel),v);
  fill.colorNode=mix(vec3(.97,.028,.006),vec3(2.15,.54,.09),seam);
  fill.opacityNode=wave.mul(.22).add(.092).add(hatch.mul(.074)).add(seam.mul(.35));

  // A single outline draw with an ink backing for bright paving. Split
  // the inner line into regular bars when the aim will no longer turn.
  const line=(center:number,half:number) => float(1).sub(
    smoothstep(float(half).sub(pixel),float(half).add(pixel),abs(v.sub(center))));
  const black=vec3(.034,.005,.003), gold=vec3(1.88,.67,.25);
  edge.colorNode=mix(black,gold,line(.44,.21));
  edge.opacityNode=float(.76).sub(smoothstep(.77,1,v).mul(.46));
  const ticks=abs(fract(co.x.mul(1.46)).sub(.5));
  const dash=float(1).sub(smoothstep(.34,.41,ticks));
  const core=max(line(.26,.122),line(.72,.111).mul(dash));
  fixed.colorNode=mix(mix(black,vec3(.72,.021,.004),line(.58,.244)),gold.mul(1.18),core);
  fixed.opacityNode=float(.91).sub(smoothstep(.82,1,v).mul(.48));
  return {hatched,fill,edge,fixed};
}
