// Proposed derivative-free *procedural colour* for phase80 relief-only bank.
// Not visually approved: this deliberately simplifies source facade solid colour.
// The separate stock/untagged phase body must use original cityWalls, never this.
import * as THREE from 'three/webgpu';
import {attribute,vec2,vec3,float,abs,clamp,color,cameraPosition,dot,floor,fract,hash,log2,max,mix,smoothstep,texture} from 'three/tsl';
export function reliefMaterial(palette,bakeNoise,{fovDegrees=52,height=600}={}){
 const m=new THREE.MeshStandardNodeMaterial({roughness:.88,metalness:0,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2});
 const src=attribute('facadeSourcePlane','vec3'),N=attribute('facadeParentNormal','vec3').normalize(),phase=attribute('facadePhase','float'),tone=attribute('tone','vec4').mul(255).toVar(),paintNo=floor(tone.y.add(.5)),own=floor(tone.w.add(.5)),storey=floor(src.y.div(3.2)),high=fract(src.y.div(3.2)).mul(3.2);
 // View geometry affects footprint, not source address identity.
 const view=src.sub(cameraPosition),mpp=view.length().mul(2*Math.tan(fovDegrees*Math.PI/360)/height).div(abs(dot(view.normalize(),N)).max(.15)).clamp(.02,8);
 // Exact source palette conversion as a select list of literal linear RGB.
 // Native select vector numeric mix, no dynamic implicit texture derivatives.
 let paint=vec3(0);
 for(let i=0;i<palette.length;i++){
  const v=palette[i],p=vec3(...[v>>16,(v>>8)&255,v&255].map(x=>Math.min(.85,(x/255)**2*1.2)));
  paint=paint.add(p.mul(paintNo.equal(i).toFloat()));
 }
 // Parent-chart "along" picks same original world axis as cityWalls.
 const along=mix(src.x,src.z,abs(N.x).greaterThan(abs(N.z)).toFloat());
 const askew=vec2(along.mul(.81).sub(src.y.mul(.59)),along.mul(.59).add(src.y.mul(.81)));
 const tex=bakeNoise();
 const L=f=>log2(max(mpp.mul(256*f),1)).clamp(0,8);
 const big=texture(tex,askew.mul(.021)).level(L(.021)),mid=texture(tex,askew.mul(.13).add(vec2(.31,.17))).level(L(.13));
 const drips=texture(tex,vec2(along.mul(.053).add(mid.g.mul(.012)),src.y.mul(.011))).level(L(.053));
 // Coherent source-derived house/lot grouping; do not use relief normal or
 // ray-plane reprojects for identity. Source procedural look is simplified.
 const plot=src.xz.sub(N.xz.mul(.7)).div(26),lot=floor(plot.add(plot.mul(2.3).cos().mul(.16))),B=hash(lot.x.add(400).mul(131).add(lot.y.add(400)).add(5200)),no=floor(phase);
 const house=floor(no.add(floor(own.mul(1.7))).div(4)),tier=floor(storey.add(own.mul(3)).div(7)),H=hash(house.mul(13).add(tier.mul(71)).add(own.mul(29)).add(1700));
 const stain=smoothstep(.4,.68,big.r.mul(.6).add(mid.r.mul(.4))),runs=smoothstep(.5,.85,drips.b).mul(smoothstep(.42,.62,mix(big.g,mid.r,.45)));
 const wash=mix(paint.mul(fract(H.mul(19)).mul(.35).add(.62)),paint.mul(fract(B.mul(31)).mul(.7).add(.65)),smoothstep(.07,.17,mpp.div(2.9)));
 const edge=abs(fract(src.y.div(3.2).add(.5)).sub(.5)).mul(3.2);
 const course=smoothstep(.06,mpp.max(.02).add(.06),edge).oneMinus().mul(.24);
 const base=wash.mul(mix(vec3(1.06,1.05,1.03),vec3(.6,.6,.56),stain)).mul(runs.mul(.42).oneMinus()).mul(mid.a.mul(.16).add(.92)).mul(course.oneMinus()).clamp(0,.9);
 m.colorNode=base;
 m.emissiveNode=vec3(0);
 return m;
}
