import {defineConfig} from 'vite';import {resolve} from 'node:path';import {realpathSync,readFileSync} from 'node:fs';
const sourceRoot=realpathSync(resolve(import.meta.dirname,'source'))+'/';
const replacement=readFileSync(resolve(import.meta.dirname,'look-candidate.ts'),'utf8');
const stock=readFileSync(resolve(import.meta.dirname,'source/pages/city/look.ts'),'utf8');
export default defineConfig({root:resolve(import.meta.dirname),resolve:{preserveSymlinks:false,dedupe:['three']},plugins:[{
 name:'exact-retaining-land-opt-in',enforce:'pre',transform(code,id){
  if(id===sourceRoot+'pages/city/look.ts'){if(code!==stock)throw Error('source look changed');return replacement;}
 }
},{name:'source-module-receipt',generateBundle(){const names=[...this.getModuleIds()].filter(x=>x.startsWith(sourceRoot)&&!x.includes('/node_modules/')).map(x=>x.replace(sourceRoot,'').split('?')[0]);this.emitFile({type:'asset',fileName:'source-modules.json',source:JSON.stringify([...new Set(names)].sort(),null,2)});}}],build:{outDir:'dist',emptyOutDir:true}});
