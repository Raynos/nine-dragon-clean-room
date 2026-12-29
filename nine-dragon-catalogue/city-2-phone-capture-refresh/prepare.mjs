import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve,relative} from 'node:path';
const [dir,out0,url0]=process.argv.slice(2);
assert.ok(dir&&out0&&url0,'usage: node prepare.mjs GAME PRIVATE_OUT http://127.0.0.1:5211');
const root=resolve(dir), out=resolve(out0), url=new URL(url0);
assert.ok(['http:','https:'].includes(url.protocol)&&['localhost','127.0.0.1','[::1]'].includes(url.hostname)&&url.pathname==='/'&&!url.search&&!url.hash&&!url.username&&!url.password,'use a local build origin with no path or query');
assert.ok(relative(root,out).startsWith('../'),'output must be outside game checkout');
const sha=execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
assert.equal(sha,'fa780640215bcf7d58a961e221a6572767f646ae','revalidate on other commits');
const trace=()=>{
 const a=window.MEDIA_ADAPTER,c=a.city,o=a.one,b=o?.screen?.renderer?.backend,f=globalThis.__fronts;
 return {query:Object.fromEntries(new URLSearchParams(location.search)),webgpu:b?.isWebGPUBackend===true,
  device:b?.device?.adapterInfo?.architecture??null,phone:f?.site?.phone??null,fronts:f?{busy:f.busy,...f.stats}:null,
  pending:a.lacks(),residents:[...c.dress.all].map(([k,v])=>[k,typeof v==='string'?v:(v.entering?'entering':'ready')]).sort(([a],[b])=>a.localeCompare(b)),
  held:[...(c.dress.away??[])].sort(),camera:a.cameraNow(),notes:window.MEDIA.notes};
};
const src=join(root,'tools/media/shoot.mjs');
const runner=join(root,'tools/media/.nd2-private-capture.mjs');
const original=readFileSync(src,'utf8'), marker='    const scale = item.detail ? 1 : 1 / dpr;';
assert.equal(original.split(marker).length,2);
const instrument='    const evidence = await P.eval('+JSON.stringify('('+trace.toString()+')()')+');\n    writeFileSync(join(OUT, "receipt.json"), JSON.stringify(evidence,null,2));\n';
const jobs=[];
const nonce=Date.now().toString(36);
for(const v of ['p','l','d'])for(const [arm,extras] of [['A1',''],['A2',''],['B','&fronts=flat']]){
 if(v==='d')continue; // keep the mobile comparison distinct from a desktop rock-window toggle
 jobs.push({family:'phone-street',id:'v3/street',v,arm,query:'made=0'+extras});
}
for(const [arm,extras] of [['A1',''],['A2',''],['B','&marketHousing=reveals']]) jobs.push({family:'night-market',id:'v3/market',v:'d',arm,query:'made=0'+extras});
mkdirSync(out,{recursive:false});
writeFileSync(runner,original.replace(marker,instrument+marker),{flag:'wx'});
const rows=jobs.map(x=>{
 const tag=[x.family,x.v,x.arm].join('-'), dir=join(out,tag);
 return {...x,cwd:root,out:dir,env:{MEDIA_SESSION:'nd2-'+nonce+'-'+tag,MEDIA_CAMERAS:join(dir,'lens.json')},
  command:[process.execPath,runner,'--url',url.origin,'--view',x.v,'--workers','1','--no-same-stage','--q',x.query,'--out',dir,x.id]};
});
writeFileSync(join(out,'jobs.json'),JSON.stringify({sha,jobs:rows},null,2)+'\n',{flag:'wx'});
console.log(join(out,'jobs.json'));
