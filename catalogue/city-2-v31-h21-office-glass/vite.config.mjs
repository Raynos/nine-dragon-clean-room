import {defineConfig} from 'vite';import {resolve} from 'node:path';import {realpathSync} from 'node:fs';
const sourceRoot=realpathSync(resolve(import.meta.dirname,'source'))+'/';
const patch=(code,pairs,label)=>{for(const [a,b] of pairs){if(code.split(a).length!==2)throw Error('source patch mismatch '+label+': '+a);code=code.replace(a,b)}return code};
export default defineConfig({root:resolve(import.meta.dirname),resolve:{preserveSymlinks:false,dedupe:['three']},plugins:[{
 name:'existing-office-far-reflection-opt-in',enforce:'pre',
 transform(code,id){
  if(!id.endsWith('/pages/city/look.ts'))return;
  return patch(code,[
   ['lit: THREE.Node, near?: NearLook): THREE.MeshStandardNodeMaterial','lit: THREE.Node, near?: NearLook, officeEnabled=false, officeAmount: THREE.Node=float(0), officeStyle: THREE.Node=float(1)): THREE.MeshStandardNodeMaterial'],
   ['q = select(is(9).and(flat.not()), mix(paint.mul(afar.mul(0.55).oneMinus()), officePane(along, p.y, own), mix(frames, float(0.95), afar.mul(0.6)).mul(0.88)), q) as unknown as V;',`
    // Original bands, occupancy and lamps kept; no new storey/pane or geometry.
    let officeGlass: V = officePane(along, p.y, own) as unknown as V;
    if(officeEnabled && !near) {
      const chosen = attribute<'float'>('macroFamily','float').greaterThan(.5).and(is(9)).and(flat.not()).and(indoors.equal(0));
      const dist = p.sub(cameraPosition as unknown as V).length();
      const phase = fract(p.y.div(3.8)) as unknown as F;
      const derivative = fwidth(p.y.div(3.8)).max(.004);
      const legible = smoothstep(.48,.16,derivative) as unknown as F;
      const topBand = smoothstep(.22,.85,phase) as unknown as F;
      // Broad current-world reflection only, anti-alias fade to average rather than aliasing a small band.
      const band = mix(float(.5),topBand,legible);
      const coarse = smoothstep(.24,.76,big.g) as unknown as F;
      const skylineTint = mix(vec3(.55,.77,1),vec3(.82,.94,1),officeStyle);
      const originalGlassMask = mix(frames,float(.95),afar.mul(.6));
      const lift = skylineTint.mul(band.mul(.115).add(coarse.mul(.065)).add(.018)).mul(originalGlassMask);
      const boost = min(lift,vec3(.12,.15,.18));
      const grade = smoothstep(75,145,dist).mul(officeAmount).mul(float(1).sub((lit as F).clamp(0,1).mul(.85)));
      officeGlass = officeGlass.add(boost.mul(select(chosen,grade,float(0)))) as unknown as V;
    }
    q = select(is(9).and(flat.not()), mix(paint.mul(afar.mul(0.55).oneMinus()), officeGlass, mix(frames, float(0.95), afar.mul(0.6)).mul(0.88)), q) as unknown as V;`]
   ],'look');
 }
},{name:'source-module-receipt',generateBundle(){const names=[...this.getModuleIds()].filter(x=>x.startsWith(sourceRoot)&&!x.includes('/node_modules/')).map(x=>x.replace(sourceRoot,'').split('?')[0]);this.emitFile({type:'asset',fileName:'source-modules.json',source:JSON.stringify([...new Set(names)].sort(),null,2)});}}],build:{outDir:'dist',emptyOutDir:true}});
