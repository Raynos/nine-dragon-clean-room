import {defineConfig} from 'vite';import {resolve} from 'node:path';import {realpathSync,readFileSync} from 'node:fs';
const sourceRoot=realpathSync(resolve(import.meta.dirname,'source'))+'/';const roof=readFileSync(resolve(import.meta.dirname,'roof-block.txt'),'utf8');
const patch=(code,pairs)=>{for(const[a,b]of pairs){if(code.split(a).length!==2)throw Error('source patch mismatch '+a);code=code.replace(a,b)}return code};
const needle='select(as.greaterThan(15.5), select(keeps, q, aged), c)) as unknown as V;';
export default defineConfig({root:resolve(import.meta.dirname),resolve:{preserveSymlinks:false,dedupe:['three']},plugins:[{name:'roof-bank-opt-in',enforce:'pre',transform(code,id){
 if(!id.endsWith('/pages/city/look.ts'))return;
 return patch(code,[['lit: THREE.Node, near?: NearLook): THREE.MeshStandardNodeMaterial','lit: THREE.Node, near?: NearLook, roofBank = false, roofAmount: THREE.Node = float(0), roofPixelCone: THREE.Node = float(.001)): THREE.MeshStandardNodeMaterial'],[needle,needle+'\n'+roof]]);
}},{name:'source-module-receipt',generateBundle(){const names=[...this.getModuleIds()].filter(x=>x.startsWith(sourceRoot)&&!x.includes('/node_modules/')).map(x=>x.replace(sourceRoot,'').split('?')[0]);this.emitFile({type:'asset',fileName:'source-modules.json',source:JSON.stringify([...new Set(names)].sort(),null,2)});}}],build:{outDir:'dist',emptyOutDir:true}});
