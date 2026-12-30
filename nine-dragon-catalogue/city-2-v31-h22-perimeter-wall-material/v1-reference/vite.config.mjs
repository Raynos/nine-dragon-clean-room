import {defineConfig} from 'vite';import {resolve} from 'node:path';import {realpathSync} from 'node:fs';
const sourceRoot=realpathSync(resolve(import.meta.dirname,'source'))+'/';
const patch=(code,pairs,label)=>{for(const [a,b] of pairs){if(code.split(a).length!==2)throw Error('source patch mismatch '+label+': '+a);code=code.replace(a,b)}return code};
export default defineConfig({root:resolve(import.meta.dirname),resolve:{preserveSymlinks:false,dedupe:['three']},plugins:[{
 name:'existing-phase80-arc-course-proposal',enforce:'pre',transform(code,id){
 if(id.endsWith('/pages/city/look.ts'))return patch(code,[
 ['lit: THREE.Node, near?: NearLook): THREE.MeshStandardNodeMaterial','lit: THREE.Node, near?: NearLook, ringEnabled=false, ringAmount: THREE.Node=float(0), ringStyle: THREE.Node=float(1)): THREE.MeshStandardNodeMaterial'],
 ['const front0 = facade({ no: un, across, storey, high: fract(floors).mul(tall), tall, own, side, soft, base: paint, patch, stain, y: p.y, along, near: by, plot: inside0 })',`const ringDist=p.sub(cameraPosition as unknown as V).length();
 const ringTarget=ringEnabled&&!near ? select(attribute<'float'>('macroFamily','float').greaterThan(.5).and(as.equal(80)).and(flat.not()).and(indoors.equal(0)), smoothstep(85,145,ringDist).mul(ringAmount),float(0)) : float(0);
 const front0 = facade({ no: un, across, storey, high: fract(floors).mul(tall), tall, own, side, soft, base: paint, patch, stain, y: p.y, along, near: by, plot: inside0, ...(ringEnabled&&!near?{ring:{weight:ringTarget,distance:ringDist,style:ringStyle}}:{}) })`]
 ],'look');
 if(id.endsWith('/pages/city/facade.ts'))return patch(code,[
 ['  /** m over the ground of the cube */ y: N;', '  ring?: {weight:N;distance:N;style:N};\n  /** m over the ground of the cube */ y: N;'],
 ['near, plot }: Front): { colour: N; shine: N;', 'near, plot,ring }: Front): { colour: N; shine: N;'],
 ['  return { colour: min(q, .9), shine: mix(shine, shineAfar, far), far };',`  if(ring){
    // Existing ring source blocks are stacked 31m from y=64; existing rendered storey remains 3.2m.
    // No additional derivative instructions: estimate broad world footprint conservatively by distance and screen.
    // Original source shader retains every original opening, house seed, shade, lamp and return path.
    const px=ring.distance.mul(.0024).max(.06), tierY=fract(y.sub(64).div(31)).mul(31), tierD=min(tierY,float(31).sub(tierY));
    const tierEdge=smoothstep(px.add(.12),px.add(1.15),tierD), lower=smoothstep(px.add(.2),px.add(2.1),tierY);
    const courseD=min(high,tall.sub(high)), groove=smoothstep(px.add(.07),px.add(.48),courseD);
    // Use original bay ordinal for bearing clumps, not a new window layout; preserve all source mask pixels.
    const loadD=abs(fract(no.add(across).add(shift).div(4)).sub(.5)).mul(11.6), loadBand=smoothstep(px.add(.10),px.add(.65),loadD);
    const guard=max(max(max(hole,rim),max(wing,rail)),max(max(slab,hung),max(cooler,drip)));
    const guard2=max(max(max(hood,pipes),max(over,wept)),max(bounce,gap));
    const openingMargin=step(px.mul(2).add(.45),border);
    const clear=step(max(guard,guard2),.000001).mul(openingMargin).mul(ring.weight);
    const tone=mix(float(.68),float(.83),ring.style);
    const depth=tierEdge.mul(.30).add(.70).mul(groove.mul(.16).add(.84)).mul(loadBand.mul(.18).add(.82));
    const shade=depth.mul(lower.mul(.16).add(.84)).mul(tone).add(float(1).sub(tone)).clamp(.58,1.);
    const catchLip=smoothstep(px.add(.48),px.add(.14),abs(tierY.sub(1.2))).mul(.08);
    q=q.mul(mix(float(1),shade.add(catchLip),clear));
  }
  return { colour: min(q, .9), shine: mix(shine, shineAfar, far), far };`]
 ],'facade');
 }},{name:'source-module-receipt',generateBundle(){const names=[...this.getModuleIds()].filter(x=>x.startsWith(sourceRoot)&&!x.includes('/node_modules/')).map(x=>x.replace(sourceRoot,'').split('?')[0]);this.emitFile({type:'asset',fileName:'source-modules.json',source:JSON.stringify([...new Set(names)].sort(),null,2)})}}],build:{target:'esnext',minify:false}});
