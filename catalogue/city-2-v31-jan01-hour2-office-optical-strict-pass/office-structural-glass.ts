// Opt-in FAR native wall shader. Original source pane/desk seeds remain unchanged.
import type { Node } from 'three/webgpu';
import { abs, attribute, cameraPosition, clamp, float, floor, fract, hash, min, max, mix, positionWorld, normalWorldGeometry, select, smoothstep, step, varying, vec3 } from 'three/tsl';

type F = Node<'float'>;
type V = Node<'vec3'>;
export interface OfficeStructuralGlass {
  amount: F;
  pixelCone: F;
  audit: F;
  /** 1 = mineral/celadon. 2 = oxidized bronze and steel. */
  style?: 1 | 2;
}
export function structuralOfficeGlass(along:F, y:F, own:F, original:V, allowed:Node<'bool'>, option:OfficeStructuralGlass): {glass:V, gate:F, target:Node<'bool'>, lit:Node<'bool'>, framed:Node<'bool'>} {
  const p = positionWorld as unknown as V, ray=p.sub(cameraPosition as unknown as V), dist=ray.length() as unknown as F;
  const N=normalWorldGeometry as unknown as V;
  const footprint=dist.mul(option.pixelCone).div(max(abs(ray.dot(N)).div(max(dist,0.01)),0.18)) as unknown as F;
  const col=floor(along.div(1.6)), row=floor(y.div(3.8)), u=fract(along.div(1.6)), v=fract(y.div(3.8));
  // This is the exact original officePane source tone and paired office desk identity.
  const tone=hash(col.add(row.mul(131)).add(own.mul(17)).add(500)) as unknown as F;
  const desk=hash(floor(along.div(3.2)).add(9000).add(row.mul(37)).add(own.mul(13))) as unknown as F;
  // Conservative margin beyond the originally authored 80 mm mullion and 380 mm horizontal frame.
  const edgeX=min(u,u.oneMinus()).mul(1.6), edgeY=min(v.mul(3.8).sub(.38), v.oneMinus().mul(3.8));
  const margin=max(float(.11),footprint.mul(.50).add(.064));
  // Same exact source face attribute on all four vertices. No interpolation between owners.
  const tagged=(varying(attribute<'float'>('officeFace','float')) as unknown as F).greaterThan(-.5);
  const target=allowed.and(tagged).toVar();
  const lit=desk.greaterThanEqual(.88).toVar();
  const framed=edgeX.lessThanEqual(margin).or(edgeY.lessThanEqual(margin)).toVar();
  const eligible=target.and(lit.not()).and(framed.not()).toVar();
  const alpha=smoothstep(margin,margin.add(.1),edgeX).mul(smoothstep(margin,margin.add(.1),edgeY)).mul(smoothstep(75,135,dist)).mul(.92) as unknown as F;
  const gate=(select(eligible,alpha,float(0)) as unknown as F).toVar();
  const cl=floor(col.div(6)), major=floor(row.div(4)), modx=col.sub(cl.mul(6)), mody=row.sub(major.mul(4)), transfer=mody.lessThan(.01), recess=modx.lessThan(.01).or(modx.greaterThan(4.99));
  const bank=fract(cl.mul(.25).add(major.mul(.125)));
  const cold=option.style===1 ? mix(vec3(.018,.044,.058),vec3(.20,.30,.36),smoothstep(.15,.95,v)):mix(vec3(.042,.085,.108),vec3(.47,.61,.72),smoothstep(.05,.95,v));
  const amber=option.style===1 ? mix(vec3(.034,.027,.022),vec3(.30,.205,.106),smoothstep(.10,.92,v)):mix(vec3(.10,.064,.027),vec3(.76,.43,.18),smoothstep(.05,.88,v));
  let reflected:V;
  if(option.style===1){
    reflected=mix(cold,amber,step(.75,bank).mul(.80)).mul(tone.mul(.46).add(.64)).mul(select(recess,float(.34),float(1))).mul(select(transfer,v.mul(.28).add(.55),float(1))).add(vec3(.92,.96,1).mul(select(v.greaterThan(.82).and(recess.not()),tone.mul(.035).add(.03),float(0)))) as unknown as V;
  }else{
    reflected=mix(cold,amber,step(.50,bank).mul(.90)).mul(tone.mul(.55).add(.58)).mul(select(recess,float(.19),float(1))).mul(select(transfer,v.mul(.30).add(.38),float(1))).add(vec3(1,.88,.70).mul(select(v.greaterThan(.82).and(recess.not()),tone.mul(.04).add(.03),float(0)))) as unknown as V;
  }
  const trial=mix(original,reflected,option.style===1?.6425:.92) as unknown as V;
  return {glass:trial,gate,target,lit,framed};
}
