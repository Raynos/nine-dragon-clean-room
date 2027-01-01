import {join} from 'node:path';import {pathToFileURL} from 'node:url';
const [main,city,pub,work]=process.argv.slice(2),argv=process.argv.slice(0,2);
const run=async(file,args)=>{process.argv=[...argv,main,city,...args];await import(pathToFileURL(join(pub,file)));};
await run('rejoin.mjs',[join(pub,'prior-residual-queue.json.gz'),join(pub,'source-owner-queue.json.gz'),join(pub,'current-rejoin-receipt.json')]);
await run('whole-source-gate.mjs',[pub]);
await run('worker-guards.mjs',[pub,join(pub,'source-owner-queue.json.gz')]);
await run('phone-corner-check.mjs',[pub]);
await run('extract.mjs',[pub,work,join(pub,'source-owner-queue.json.gz'),join(pub,'lenses.json'),'faces']);
