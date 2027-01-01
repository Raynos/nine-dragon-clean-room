import {defineConfig} from 'vite'; import {resolve} from 'node:path'; import {realpathSync,readFileSync} from 'node:fs'; import {createHash} from 'node:crypto';
const p=resolve(import.meta.dirname,'..'),root=realpathSync(resolve(import.meta.dirname,'source'))+'/';
const exactFiles=new Map();
export default defineConfig({root:resolve(import.meta.dirname),resolve:{preserveSymlinks:false,dedupe:['three']},plugins:[{
 name:'exact-ward-source-opt-in',enforce:'pre',
 resolveId(id,importer){if(id==='./ward-surface'&&importer?.endsWith('/pages/city/facade.ts'))return resolve(p,'publish/ward-surface.ts')},
 transform(code,id){if(id.startsWith(root)&&!id.startsWith(root+'node_modules/'))exactFiles.set(id.slice(root.length),createHash('sha256').update(readFileSync(id)).digest('hex'));
  if(id===root+'pages/city/facade.ts')return readFileSync(resolve(p,'facade.candidate.ts'),'utf8');
  if(id===root+'pages/city/look.ts')return readFileSync(resolve(p,'look.candidate.ts'),'utf8');
 },
 generateBundle(){this.emitFile({fileName:'compiled-original-source-hashes.json',type:'asset',source:JSON.stringify(Object.fromEntries([...exactFiles.entries()].sort()),null,2)})}
}],build:{target:'esnext',outDir:'dist',emptyOutDir:true,assetsInlineLimit:0,chunkSizeWarningLimit:3000}})
