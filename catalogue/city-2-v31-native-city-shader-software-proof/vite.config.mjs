import {defineConfig} from 'vite';import {resolve} from 'node:path';
export default defineConfig({root:resolve(import.meta.dirname),resolve:{preserveSymlinks:false,dedupe:['three']},build:{outDir:'dist',emptyOutDir:true}});
