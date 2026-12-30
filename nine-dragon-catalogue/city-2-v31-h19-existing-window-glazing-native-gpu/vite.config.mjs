import {defineConfig} from 'vite';import {resolve} from 'node:path';import {realpathSync} from 'node:fs';
const sourceRoot=realpathSync(resolve(import.meta.dirname,'source'))+'/';
const patch=(code,pairs,label)=>{for(const [a,b] of pairs){if(code.split(a).length!==2)throw Error('source patch mismatch '+label+': '+a);code=code.replace(a,b)}return code};
export default defineConfig({root:resolve(import.meta.dirname),resolve:{preserveSymlinks:false,dedupe:['three']},plugins:[{
 name:'existing-pane-opt-in',enforce:'pre',
 transform(code,id){
  if(id.endsWith('/pages/city/facade.ts'))return patch(code,[
    ['}: Front): { colour: N; shine: N;', '}: Front, glazeGrade?: N, glazeStyle?: N): { colour: N; shine: N;'],
    ['const polished: N = mix(pane.mul(.52).add(room.reflection), cloth, blind.mul(here));',
    `// Original room, occupancy, aperture shape, frames, shutters, rails, glass and emissive stay identical.
  // Reflection-only variant for the existing FAR panes; no new opening or window ID.
  const oldPane: N = pane.mul(.52).add(room.reflection);
  let glazing: N = oldPane;
  if(glazeGrade !== undefined) {
    const broad: N = mix(smoothstep(y0,y1,high),float(.54),smoothstep(.10,.33,side));
    const read: N = smoothstep(.46,.20,side);
    const shade: N = read.mul(glazeGrade).mul(mix(float(1),float(.30),awake));
    const skyTint: N = mix(vec3(.72,.89,1),vec3(.91,.96,1),glazeStyle ?? float(1));
    // Bounded existing reflection response, with a broad upper-pane gradient.
    // All subpixel edges retain the original box and mask, not a synthetic window.
    const boost: N = min(room.reflection.mul(.70).add(skyTint.mul(broad.mul(.055).add(.015))),vec3(.10,.11,.12)).mul(shade);
    glazing = oldPane.add(boost);
  }
  const polished: N = mix(glazing, cloth, blind.mul(here));`]
    ],'facade');
  if(!id.endsWith('/pages/city/look.ts'))return;
  return patch(code,[
   ['lit: THREE.Node, near?: NearLook): THREE.MeshStandardNodeMaterial','lit: THREE.Node, near?: NearLook, glazeEnabled=false, glazeAmount: THREE.Node=float(0), glazeStyle: THREE.Node=float(1)): THREE.MeshStandardNodeMaterial'],
   ['plot: inside0 }), /* (from afar','plot: inside0 }, glazeEnabled && !near ? (select(attribute<\'float\'>(\'macroFamily\',\'float\').greaterThan(.5).and(flat.not()).and(indoors.equal(0)).and(home.or(back)), smoothstep(75,150,p.sub(cameraPosition as unknown as V).length()).mul(glazeAmount as F).mul(float(1).sub((lit as F).clamp(0,1).mul(.85))),float(0))) : undefined, glazeStyle), /* (from afar']
   ],'look');
 }
},{name:'source-module-receipt',generateBundle(){const names=[...this.getModuleIds()].filter(x=>x.startsWith(sourceRoot)&&!x.includes('/node_modules/')).map(x=>x.replace(sourceRoot,'').split('?')[0]);this.emitFile({type:'asset',fileName:'source-modules.json',source:JSON.stringify([...new Set(names)].sort(),null,2)});}}],build:{outDir:'dist',emptyOutDir:true}});
