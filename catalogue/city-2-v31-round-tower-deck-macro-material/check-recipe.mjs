import './hooks.mjs'
import assert from 'node:assert/strict';import {writeFileSync} from 'node:fs'
const T=await import('three/tsl');const R=await import('./roof-macro-proposal.ts');
assert.equal(typeof T.atan,'function');const node=R.roofMacroColour(T.vec3(.3,.3,.3));assert.ok(node.isNode);
writeFileSync(process.argv[4],JSON.stringify({threeVersion:'0.187.0',result:'TSL JS graph constructed headlessly',gpuCompiled:false,gameIntegrated:false,scope:'Checks import/API names and construction only. Does not validate real WebGPU/WebGL shader compile, frame or performance.'},null,2)+'\n')
