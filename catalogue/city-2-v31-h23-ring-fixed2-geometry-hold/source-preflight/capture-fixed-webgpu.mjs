import {spawn} from 'node:child_process';import {createServer} from 'node:http';import {readFileSync,writeFileSync,mkdtempSync,rmSync,existsSync} from 'node:fs';import {join,resolve,extname} from 'node:path';import {tmpdir} from 'node:os';import {createHash} from 'node:crypto';import {gunzipSync} from 'node:zlib';
const [dist,out]=process.argv.slice(2).map(x=>resolve(x)),chrome=process.env.CHROME;if(!chrome)throw Error('CHROME required');
const w=Number(process.env.WIDTH??640),h=Number(process.env.HEIGHT??400),query=process.env.ND2_QUERY??'',budget=Number(process.env.PATIENCE??180000);
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.gz':'application/gzip','.png':'image/png'};
const server=createServer((req,res)=>{try{const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname),p=resolve(dist,'.'+(pathname==='/'?'/index.html':pathname));if(!p.startsWith(dist+'/')||!existsSync(p)){res.writeHead(404).end();return;}res.writeHead(200,{'content-type':mime[extname(p)]??'application/octet-stream','cache-control':'no-store'}).end(readFileSync(p));}catch(e){res.writeHead(500).end(String(e));}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const address='http://127.0.0.1:'+server.address().port+'/?w='+w+'&h='+h+query;
const profile=mkdtempSync(join(tmpdir(),'nd2-native-shader-')),child=spawn(chrome,['--headless=new','--remote-debugging-port=0','--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader','--use-webgpu-adapter=swiftshader','--disable-dev-shm-usage','--no-first-run',`--user-data-dir=${profile}`,`--window-size=${w},${h}`,'about:blank'],{stdio:['ignore','ignore','pipe']});
let err='',ws,receipt={status:'pending',images:[],events:[],scope:'Actual frozen H22 current group0 ring complete-owner optional geometry/phase/parent/depth native Whole/Joined/BatchedMesh; single-sample WebGPU exact authored source viewport, same-render RGBA16F raw and deterministic derived box resolve. Strict source stock and actual fixture RGB interior guard. Simplified private native source subset, not gameplay.'},exit=1;
const deadline=Number(process.env.ND2_DEADLINE_UTC_MS??0),shouldStop=()=>existsSync(join(out,'.stop'))||(deadline>0&&Date.now()>=deadline);
const time=(p,ms)=>{let timer,poll;const rejector=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout '+ms+' ms')),ms);poll=setInterval(()=>{if(shouldStop())reject(Error('coordinated lane stop/deadline'));},250);timer.unref();poll.unref();});return Promise.race([p,rejector]).finally(()=>{clearTimeout(timer);clearInterval(poll)});};
const checkpoint=()=>writeFileSync(join(out,'shader-capture-incremental.json'),JSON.stringify(receipt,null,2));
try{
 const url=await time(new Promise((ok,no)=>{child.stderr.on('data',b=>{err+=b;const m=err.match(/listening on (ws:\S+)/);if(m)ok(m[1])});child.on('close',()=>no(Error('Chrome closed')))}),30000);
 ws=new WebSocket(url);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});let seq=0;const waiting=new Map();
 ws.onmessage=e=>{const m=JSON.parse(e.data),p=waiting.get(m.id);if(p){waiting.delete(m.id);if(m.error)p[1](Error(m.error.message));else p[0](m.result);}else if(m.method==='Runtime.exceptionThrown'||m.method==='Runtime.consoleAPICalled'&&['error','warning'].includes(m.params?.type)||m.method==='Log.entryAdded'&&m.params.entry.level==='error')receipt.events.push({method:m.method,message:m.params.exceptionDetails?.exception?.description??m.params.args?.map(a=>a.value??a.description).join(' ')??m.params.entry?.text??''});};
 const send=(method,params={},sessionId)=>new Promise((r,j)=>{const id=++seq;waiting.set(id,[r,j]);ws.send(JSON.stringify({id,method,params,sessionId}))});const {targetId}=await send('Target.createTarget',{url:'about:blank'}),{sessionId:s}=await send('Target.attachToTarget',{targetId,flatten:true}),tab=(m,p)=>send(m,p,s);
 for(const domain of ['Page','Runtime','Log'])await tab(domain+'.enable');await tab('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:false});
 await tab('Page.navigate',{url:address});const start=Date.now();let state={};
 while(Date.now()-start<budget){const x=await time(tab('Runtime.evaluate',{expression:'window.preview',returnByValue:true}),30000).catch(e=>({failure:String(e)}));state=x.result?.value??{failure:x.failure??x.exceptionDetails?.text};console.log(Date.now()-start,state.stage,state.backend,state.failure);receipt.state=state;checkpoint();if(shouldStop())throw Error('coordinated lane deadline');if(state.stage==='ready'||state.stage==='failed')break;await new Promise(r=>setTimeout(r,1000));}
 if(state.stage!=='ready')throw Error('stock native subset not ready '+JSON.stringify(state).slice(0,1200));
 if(query.includes('backend=webgl')?state.backend!=='WebGL2':state.backend!=='WebGPU')throw Error('unexpected renderer backend '+state.backend);
 async function capture(name){const p=await time(tab('Page.captureScreenshot',{format:'png',fromSurface:true}),45000);const b=Buffer.from(p.data,'base64');writeFileSync(join(out,name),b);receipt.images.push({name,sha256:createHash('sha256').update(b).digest('hex'),bytes:b.length});}
 const waitForFont=await time(tab('Runtime.evaluate',{expression:'document.fonts.ready.then(()=>true)',awaitPromise:true,returnByValue:true}),30000);
 await new Promise(r=>setTimeout(r,1000));let a;
 const modes=[['original','cold-stock'],['original','stock-a'],['original','stock-b'],['original','stock-c'],['optional-stock-no-depth','optional-stock-no-depth'],['optional-stock-depth','optional-stock-depth'],['candidate-no-depth','candidate-no-depth-a'],['candidate-no-depth','candidate-no-depth-b'],['candidate-depth','candidate-depth-a'],['candidate-depth','candidate-depth-b'],['optional-stock-depth','restored-stock-depth'],['original','restored-original-a'],['original','restored-original-b']];
 for(const [mode,tag] of modes){
  if(shouldStop())throw Error('coordinated lane stop before '+tag);
  a=await time(tab('Runtime.evaluate',{expression:`window.previewFrame('${mode}')`,awaitPromise:true,returnByValue:true}),budget);if(a.exceptionDetails)throw Error(a.exceptionDetails.text);
  receipt[tag]=a.result.value;
  const linear=receipt[tag].linear;
  if(!linear?.rawGzipBase64)throw Error('same actual raw RGBA16F archive required '+tag);
  const gz=Buffer.from(linear.rawGzipBase64,'base64'),rawLinear=gunzipSync(gz),shaLinear=createHash('sha256').update(rawLinear).digest('hex');if(shaLinear!==linear.sha256||rawLinear.length!==w*h*8||linear.bytes!==w*h*8)throw Error('actual native linear readback mismatch '+tag);
  const rawName='linear-'+shaLinear+'.rgba16f.gz',rawPath=join(out,rawName);
  if(!existsSync(rawPath))writeFileSync(rawPath,gz);
  else if(createHash('sha256').update(gunzipSync(readFileSync(rawPath))).digest('hex')!==shaLinear)throw Error('raw pre-tone cached archive mismatch');
  linear.rawGzipFile=rawName;linear.rawGzipSHA256=createHash('sha256').update(readFileSync(rawPath)).digest('hex');delete linear.rawGzipBase64;
  const resolved=receipt[tag].linear?.resolve;
  if(resolved?.rgbBase64){const raw=Buffer.from(resolved.rgbBase64,'base64');const sha=createHash('sha256').update(raw).digest('hex');if(sha!==resolved.rgbSha256||raw.length!==resolved.displayWidth*resolved.displayHeight*3)throw Error('fixed readback resolve byte/hash mismatch '+tag);writeFileSync(join(out,tag+'.resolved.rgb'),raw);delete resolved.rgbBase64;resolved.rgbFile=tag+'.resolved.rgb';}
  checkpoint();await capture(tag+'.png');checkpoint();
 }
 const final=await time(tab('Runtime.evaluate',{expression:'window.preview',returnByValue:true}),30000);receipt.state=final.result.value;receipt.status='rendered';checkpoint();exit=0;
}catch(e){receipt.error=String(e?.stack??e);receipt.status='failed';console.error(receipt.error);}
finally{writeFileSync(join(out,'shader-capture-receipt.json'),JSON.stringify(receipt,null,2));ws?.close();child.kill();server.close();setTimeout(()=>{try{rmSync(profile,{recursive:true,force:true,maxRetries:3})}catch{}process.exit(exit)},1000);}
