import {defineConfig} from 'vite';
import {resolve} from 'node:path';
export default defineConfig({
  root:resolve(import.meta.dirname),
  server:{host:'127.0.0.1',strictPort:true,fs:{allow:[resolve(import.meta.dirname),resolve(import.meta.dirname,'source')]}},
  resolve:{preserveSymlinks:false,dedupe:['three']},
  build:{outDir:'dist',emptyOutDir:true},
});
