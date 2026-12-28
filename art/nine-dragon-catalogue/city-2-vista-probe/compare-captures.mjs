import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';

export function compare(before,after,{mode,shots}){
 assert.ok(['coarse-only','flat','phone'].includes(mode),'set a known test mode');
 const view=mode==='phone'?'p':'d';
 const group = rows => {
   const map = new Map(rows.map(q=>[q.id,q]));
   assert.ok(map.size===rows.length && map.size===shots.length && shots.every(id=>map.has(id)), 'incomplete or duplicated capture set');
   return map;
 };
 const a=group(before),b=group(after);
 const keys=['id','view','size','pixelRatio','picture','hud','position','quaternion','target','fovVertical','aspect','near','far','projection','offset','hour','weather','hero','held','resident','farCells','effectiveBackend','browser'];
 const summarize = q => ({effectiveBackend:q.effectiveBackend,browser:q.browser,fronts:q.fronts,held:q.held,resident:q.resident,farCells:q.farCells,activeLamps:q.readiness.length>0});
 const notes=[],results=shots.map(id=>{
   for (const [q,expected] of [[a.get(id),null],[b.get(id),mode]]) {
     assert.ok(q.view===view && q.position && q.projection && q.query, 'missing view or camera metadata');
     assert.ok(['webgpu','webgl2'].includes(q.effectiveBackend), 'missing effective GPU backend');
     assert.ok(typeof q.browser==='string' && q.browser.length>0,'missing browser identity');
     assert.equal(q.query.fronts,expected,'wrong façade treatment');
     assert.ok(Array.isArray(q.readiness)&&q.readiness.every(reason=>reason==='lamps'),'unsettled: '+JSON.stringify(q.readiness));
     assert.ok(q.farCells?.missing===0, 'unsettled far cells');
     if(mode==='phone' && expected===null){assert.equal(q.fronts,null,'phone control must have no frontend worker');continue;}
     const p=q.fronts?.probe;
     assert.ok(p&&!q.fronts.busy&&p.pending===0&&p.queued===0&&!p.next&&p.flatFallback===0,'fronts are cold, absent, or unfinished');
     assert.equal(p.mode,expected??'stock');
     assert.equal(p.phone,view==='p','wrong device path');
     if(p.coarse.broken||p.fine.broken||p.rock.broken) notes.push({id,mode:p.mode,broken:{coarse:p.coarse.broken,fine:p.fine.broken,rock:p.rock.broken}});
     if(mode==='coarse-only'&&expected!==null) assert.equal(p.fine.in,0);
   }
   const x=a.get(id),y=b.get(id);
   for(const k of keys) assert.deepEqual(x[k],y[k],id+' '+k+' differs');
   for(const k of ['clock','gl']) assert.equal(x.query[k],y.query[k],id+' '+k+' differs');
   let disposition='matched';
   if(mode==='coarse-only'){
     const before=x.fronts.probe,after=y.fronts.probe;
     for(const p of [before,after]){
       assert.ok(p.coarse.broken===0 && p.fine.broken===0 && p.rock.broken===0,id+' broken tiles invalidate the isolation');
       assert.ok(Array.isArray(p.rockIn) && new Set(p.rockIn).size===p.rock.in && p.rockIn.length===p.rock.in,id+' missing or malformed rock tile identities');
     }
     assert.deepEqual(before.rockIn,after.rockIn,id+' rock tile identities differ');
     assert.equal(before.coarse.in,after.coarse.in,id+' coarse residency differs');
     disposition=before.fine.in>0?'active-fine-tier':'inactive-fine-tier';
   }
   return {id,disposition,before:summarize(x),after:summarize(y)};
 });
 return {mode,view,notes,results};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [mode,base,trial,...shots]=process.argv.slice(2);
 assert.ok(shots.length&&base&&trial,'usage: node compare-captures.mjs mode stock.json trial.json shot1 [shot2...]');
 const read=p=>JSON.parse(readFileSync(p,'utf8'));
 console.log(JSON.stringify(compare(read(base),read(trial),{mode,shots}),null,2));
}
