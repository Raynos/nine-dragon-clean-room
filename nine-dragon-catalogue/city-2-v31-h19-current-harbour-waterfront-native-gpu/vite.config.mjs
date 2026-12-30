import {defineConfig} from 'vite';
import {resolve} from 'node:path';
import {realpathSync} from 'node:fs';
const root=resolve(import.meta.dirname);
export default defineConfig({root,resolve:{preserveSymlinks:false,dedupe:['three']},plugins:[{name:'module-receipt',generateBundle(){const prefix=realpathSync(resolve(root,'source'))+'/';const files=[...this.getModuleIds()].filter(x=>x.startsWith(prefix)&&!x.includes('/node_modules/')).map(x=>x.slice(prefix.length).split('?')[0]);this.emitFile({type:'asset',fileName:'source-modules.json',source:JSON.stringify([...new Set(files)].sort(),null,2)})}}],build:{outDir:'dist',emptyOutDir:true}});
