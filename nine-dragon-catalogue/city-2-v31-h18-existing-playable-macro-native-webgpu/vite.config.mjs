import {defineConfig} from 'vite';import {resolve} from 'node:path';import {realpathSync} from 'node:fs';
const sourceRoot=realpathSync(resolve(import.meta.dirname,'source'))+'/';
const patch=(code, pairs, label)=>{for(const [a,b] of pairs){if(code.split(a).length!==2)throw Error('source patch mismatch '+label+': '+a);code=code.replace(a,b)}return code};
export default defineConfig({root:resolve(import.meta.dirname),resolve:{preserveSymlinks:false,dedupe:['three']},plugins:[{
 name:'source-macro-opt-in',enforce:'pre',
 transform(code,id){
  if(id.endsWith('/pages/city/facade.ts'))return patch(code,[
    ['colour: N; shine: N; /** 1 where only the far form is left */','colour: N; macroGuard: N; shine: N; /** 1 where only the far form is left */'],
    ['return { colour: min(q, .9), shine:','// Conservative derivative-expanded protection. Original graph is not rewritten.\n  const macroGuard: N = max(max(max(hole,rim),max(wing,hood)),max(max(rail,slab),max(hung,cooler))).add(bounce).add(gap).add(pipes).add(drip).add(over).add(box(across,.045,.955,side.add(.035)).mul(box(high,-.07,2.90,soft.add(.06))).mul(on)).add(box(across,x0.sub(.19),x1.add(.19),side.add(.035)).mul(box(high,y0.sub(.13),y1.add(.30),soft.add(.06))).mul(some));\n  return { colour: min(q, .9), macroGuard, shine:']
    ],'facade');
  if(!id.endsWith('/pages/city/look.ts'))return;
  return patch(code,[
   ['lit: THREE.Node, near?: NearLook): THREE.MeshStandardNodeMaterial','lit: THREE.Node, near?: NearLook, macroEnabled = false, macroAmount: THREE.Node = float(0)): THREE.MeshStandardNodeMaterial'],
   ['select(as.greaterThan(15.5), select(keeps, q, aged), c)) as unknown as V;', `select(as.greaterThan(15.5), select(keeps, q, aged), c)) as unknown as V;
    // Optional existing FAR source face bank, no derivatives inside a varying branch.
    // A single smooth distance fade leaves active near, windows, lights, roofs and all non-owner faces unmodified.
    if(macroEnabled && !near) {
      const mark = attribute<'float'>('macroFamily','float') as unknown as F;
      const ownFace = mark.greaterThan(.5).and(flat.not()).and(indoors.equal(0));
      const opaque = as.equal(16).or(as.equal(19));
      const plasterOnly = home.or(back).and((front0.macroGuard as F).equal(0));
      const enabled = ownFace.and(opaque.or(plasterOnly));
      const fade = smoothstep(90, 150, p.sub(cameraPosition as unknown as V).length()) as unknown as F;
      const band = p.y.div(10.8) as unknown as F;
      const width = fwidth(band) as unknown as F;
      const phase = fract(band) as unknown as F;
      const datum = smoothstep(.015, .065, phase).mul(smoothstep(.15,.09,phase)).mul(smoothstep(.035,.18,width).oneMinus()) as unknown as F;
      const cap = smoothstep(.86,.91,phase).mul(smoothstep(.985,.96,phase)).mul(smoothstep(.035,.18,width).oneMinus()) as unknown as F;
      const bayLine = line(along.div(9.6) as unknown as F,.045).mul(.22) as unknown as F;
      const cellTint = select(mark.lessThan(1.5),vec3(1.16,.89,.72),select(mark.lessThan(2.5),vec3(.74,1.03,1.12),select(mark.lessThan(3.5),vec3(1.17,1.07,.84),vec3(.88,.92,1.11)))) as unknown as V;
      const lightShade = float(1.08).sub(datum.mul(.35)).add(cap.mul(.18)).sub(bayLine) as unknown as F;
      const strength = fade.mul(macroAmount as F).mul(select(opaque,float(1),float(.66))) as unknown as F;
      // Multiplicative identity for all zero-mask pixels, no change to stock phase/shininess or geometry.
      const multiplier = select(enabled,mix(vec3(1),clamp(cellTint.mul(lightShade),vec3(.57),vec3(1.36)),strength),vec3(1)) as unknown as V;
      c = c.mul(multiplier) as unknown as V;
    }`]
   ],'look');
 }
},{name:'source-module-receipt',generateBundle(){const names=[...this.getModuleIds()].filter(x=>x.startsWith(sourceRoot)&&!x.includes('/node_modules/')).map(x=>x.replace(sourceRoot,'').split('?')[0]);this.emitFile({type:'asset',fileName:'source-modules.json',source:JSON.stringify([...new Set(names)].sort(),null,2)});}}],build:{outDir:'dist',emptyOutDir:true}});
