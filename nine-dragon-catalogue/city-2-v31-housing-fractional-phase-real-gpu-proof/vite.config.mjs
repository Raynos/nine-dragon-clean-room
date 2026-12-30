import {defineConfig} from 'vite';import {resolve} from 'node:path';
export default defineConfig({root:resolve(import.meta.dirname),resolve:{preserveSymlinks:false,dedupe:['three']},plugins:[{
 name:'phase-material-exact-pinned-source',
 enforce:'pre',
 transform(code,id){if(!id.endsWith('/pages/city/look.ts'))return;
  const patches=[
   ["lit: THREE.Node, near?: NearLook): THREE.MeshStandardNodeMaterial","lit: THREE.Node, near?: NearLook, useFacadePhase = false): THREE.MeshStandardNodeMaterial"],
   ["const up = p.y.div(3).sub(as.sub(64).div(12))","const phaseZ = useFacadePhase ? attribute<'float'>('facadePhase', 'float') as unknown as F : t.z as unknown as F; const up = p.y.div(3).sub(as.sub(64).div(12))"],
   ["un = floor(t.z), across = fract(t.z)","un = floor(phaseZ), across = fract(phaseZ)"],
   ["side = (fwidth(t.z) as unknown as F)","side = (fwidth(phaseZ) as unknown as F)"],
   ["across: t.z as unknown as F","across: (useFacadePhase ? attribute<'float'>('facadePhase', 'float') : t.z) as unknown as F"]
  ];for(const [a,b] of patches){if(code.split(a).length!==2)throw Error('source phase patch mismatch: '+a);code=code.replace(a,b)}return code;
 }
},{name:'source-module-receipt',generateBundle(){const names=[...this.getModuleIds()].filter(x=>x.startsWith('/tmp/nd2-stock-31ef/')&&!x.includes('/node_modules/')).map(x=>x.replace('/tmp/nd2-stock-31ef/','').split('?')[0]);this.emitFile({type:'asset',fileName:'source-modules.json',source:JSON.stringify([...new Set(names)].sort(),null,2)});}}],build:{outDir:'dist',emptyOutDir:true}});
